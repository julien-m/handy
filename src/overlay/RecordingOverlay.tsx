import { listen } from "@tauri-apps/api/event";
import { platform } from "@tauri-apps/plugin-os";
import { RotateCcw } from "lucide-react";
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import "./RecordingOverlay.css";
import { commands, events } from "@/bindings";
import type {
  LiveDraft,
  StreamPhase,
  StreamPhaseEvent,
  StreamTextEvent,
  StreamWorkKind,
} from "@/bindings";
import i18n, { syncLanguageFromSettings } from "@/i18n";
import type { ModelStateEvent } from "@/lib/types/events";
import { getLanguageDirection } from "@/lib/utils/rtl";
import { IndicatorStack, useIndicatorExtras } from "./indicator-stack";
import { snapshotText } from "./live-draft-model";
import { LiveTranscriptField } from "./live-transcript-field";

/** Only the macOS overlay can take the keyboard without activating Handy (026). */
function overlayAcceptsTyping(): boolean {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
}

type OverlayState = "recording" | "streaming" | "transcribing" | "processing";

// Number of reactive bars in the waveform (the simple, smoothed style shared by
// every overlay form). Mic levels arrive as 16 FFT buckets; we take the first N.
const WAVE_BARS = 9;

// Only call out a model load in the Live preview once it has run this long.
// Warm loads finish in well under this (~0.2s on Apple Silicon, ~1.5s on a
// Windows CPU backend), so the common case never flashes a loading notice while
// the user is speaking; cold loads can take 40s+.
const SLOW_MODEL_LOAD_MS = 2000;

const RecordingOverlay: React.FC = () => {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [state, setState] = useState<OverlayState>("recording");
  // `Stream::play()` returning does not mean hardware callbacks are flowing.
  // Stay visually in an arming state until the backend processes the first
  // actual microphone sample chunk.
  const [captureGeneration, setCaptureGeneration] = useState<number | null>(
    null,
  );
  const captureReady = captureGeneration !== null;
  // Recording starts while the model loads in the background. Say so, otherwise
  // a cold start looks like an empty Live preview that ignores speech, then a
  // hung "Transcribing..." spinner. Once recording stops, any in-flight load is
  // the wait, so the working label reflects it immediately; the Live notice
  // waits for the load to be slow so fast loads don't flash it mid-speech.
  const [modelLoading, setModelLoading] = useState(false);
  const [modelLoadSlow, setModelLoadSlow] = useState(false);
  const modelLoadTimerRef = useRef<ReturnType<typeof setTimeout>>();
  // Latched per Live session: once the loading notice has opened the panel, keep
  // it open after the load so it doesn't collapse and reopen when text arrives.
  const [loadNoticeShown, setLoadNoticeShown] = useState(false);
  const [hasShownText, setHasShownText] = useState(false);
  const [levels, setLevels] = useState<number[]>(Array(WAVE_BARS).fill(0));
  const [streamText, setStreamText] = useState<StreamTextEvent>({
    committed: "",
    tentative: "",
  });
  // 026: the user's edit of the live transcript, and the revision of its last update, which
  // only increases within a capture so the backend can ignore late or pre-reset updates.
  const [draft, setDraft] = useState<LiveDraft | null>(null);
  const draftRevisionRef = useRef(0);
  // 026: between a reset click and the backend's clearing snapshot (emitted at the audio cut),
  // previews still describe the discarded speech; they are not shown, so no edit anchors on them.
  const resetPendingRef = useRef(false);
  const [phase, setPhase] = useState<StreamPhase>("listening");
  const [workKind, setWorkKind] = useState<StreamWorkKind>("transcribing");
  const [elapsed, setElapsed] = useState(0);
  // Bumped on each new streaming session so the Live card remounts fresh (replays
  // the pop-in, and never animates in from the previous panel's open size).
  const [session, setSession] = useState(0);
  // Overlay placement (top vs bottom of the screen). The Live panel grows downward
  // from a top overlay (oldest line under the pill) and upward from a bottom one.
  const [position, setPosition] = useState<"top" | "bottom">("bottom");
  // True once live text overflows the cap. A top overlay fades its top edge only
  // while overflowing, so the resting first line stays crisp flush under the pill.
  const [overflowing, setOverflowing] = useState(false);

  const smoothedLevelsRef = useRef<number[]>(Array(16).fill(0));
  // Live-text scroll-back: the text region "sticks" to the newest line while the
  // user is at the bottom; if they scroll up to read history, auto-follow pauses
  // until they scroll back down.
  const capRef = useRef<HTMLDivElement>(null);
  const pinnedRef = useRef(true);
  const direction = getLanguageDirection(i18n.language);
  // Prompt (005), destination (006) and notices (005, 007) around the Handy pill.
  const extras = useIndicatorExtras({
    isVisible,
    state,
    phase,
    position,
    direction,
  });
  const withDestination = extras.withDestination;

  useEffect(() => {
    const setupEventListeners = async () => {
      const unlistenShow = await listen("show-overlay", async (event) => {
        const overlayState = event.payload as OverlayState;
        // Reset synchronously before settings I/O. A fast microphone can emit
        // recording-ready while the awaits below are in flight; resetting after
        // them would overwrite that event and leave the overlay stuck arming.
        if (overlayState === "recording" || overlayState === "streaming") {
          setCaptureGeneration(null);
          smoothedLevelsRef.current = Array(16).fill(0);
          setLevels(Array(WAVE_BARS).fill(0));
          setStreamText({ committed: "", tentative: "" });
          setHasShownText(false);
          setDraft(null);
          draftRevisionRef.current = 0;
          resetPendingRef.current = false;
        }

        await syncLanguageFromSettings();
        // The Live panel flows downward from a top overlay and upward from a
        // bottom one; read the placement so the layout can flip to match.
        try {
          const settings = await commands.getAppSettings();
          if (settings.status === "ok") {
            setPosition(
              settings.data.overlay_position === "top" ? "top" : "bottom",
            );
          }
        } catch {
          // Keep the previous/default placement if settings can't be read.
        }
        setState(overlayState);
        if (overlayState === "streaming") {
          setPhase("listening");
          setWorkKind("transcribing");
          setElapsed(0);
          setLoadNoticeShown(false);
          setSession((s) => s + 1); // remount the card fresh for this session
        }
        setIsVisible(true);
      });

      const unlistenHide = await listen("hide-overlay", () => {
        setIsVisible(false);
        setCaptureGeneration(null);
      });

      const unlistenReady = await listen<number>(
        "recording-ready",
        ({ payload }) => {
          setElapsed(0);
          setCaptureGeneration(payload);
        },
      );

      const unlistenLevel = await listen<number[]>("mic-level", (event) => {
        const newLevels = event.payload as number[];
        // Exponential smoothing across the 16 buckets, then take the first N
        // bars for the shared waveform.
        const smoothed = smoothedLevelsRef.current.map((prev, i) => {
          const target = newLevels[i] || 0;
          return prev * 0.7 + target * 0.3;
        });
        smoothedLevelsRef.current = smoothed;
        setLevels(smoothed.slice(0, WAVE_BARS));
      });

      const unlistenStream = await events.streamTextEvent.listen((event) => {
        const { committed, tentative } = event.payload;
        if (resetPendingRef.current) {
          // Only the reset's clearing snapshot acknowledges it; older previews are dropped.
          if (committed || tentative) return;
          resetPendingRef.current = false;
        }
        if (committed || tentative) setHasShownText(true);
        else pinnedRef.current = true;
        setStreamText(event.payload);
      });

      const unlistenPhase = await events.streamPhaseEvent.listen((event) => {
        const payload: StreamPhaseEvent = event.payload;
        // Once the capture ends, previews describe what the stop delivers.
        if (payload.phase === "working") resetPendingRef.current = false;
        setPhase(payload.phase);
        if (payload.kind) setWorkKind(payload.kind);
      });

      // The backend ends every `loading_started` with exactly one of completed
      // or failed, so only those end a load. Other events (e.g. `unloaded` from
      // the idle watcher) aren't ordered against an in-flight load and must not
      // clear it.
      const unlistenModel = await listen<ModelStateEvent>(
        "model-state-changed",
        (event) => {
          const type = event.payload.event_type;
          if (type === "loading_started") {
            clearTimeout(modelLoadTimerRef.current);
            setModelLoading(true);
            setModelLoadSlow(false);
            modelLoadTimerRef.current = setTimeout(
              () => setModelLoadSlow(true),
              SLOW_MODEL_LOAD_MS,
            );
          } else if (
            type === "loading_completed" ||
            type === "loading_failed"
          ) {
            clearTimeout(modelLoadTimerRef.current);
            setModelLoading(false);
            setModelLoadSlow(false);
          }
        },
      );

      return () => {
        unlistenShow();
        unlistenHide();
        unlistenReady();
        unlistenLevel();
        unlistenStream();
        unlistenPhase();
        unlistenModel();
        clearTimeout(modelLoadTimerRef.current);
      };
    };

    setupEventListeners();
  }, []);

  // Elapsed capture timer starts only once microphone samples are flowing. The compact pill
  // shows it only next to a destination badge (006 mockup).
  const timed =
    state === "streaming" || (state === "recording" && withDestination);
  useEffect(() => {
    if (!timed || !isVisible || !captureReady) return;
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, [timed, isVisible, captureReady]);

  // Stick to the bottom as text streams in — but only while pinned, so a user who
  // has scrolled up to read history isn't yanked back down by the next chunk.
  useLayoutEffect(() => {
    const el = capRef.current;
    if (!el) return;
    // Fade the top edge only once text actually overflows the cap.
    setOverflowing(el.scrollHeight > el.clientHeight + 1);
    // While the user edits, the scroll stays where the user put it (026).
    const editing = el.contains(document.activeElement);
    if (pinnedRef.current && !editing) el.scrollTop = el.scrollHeight;
  }, [streamText, draft]);

  // @spec FR-003: Send each edit with a newer revision — .specs/features/026-edit-live-transcript/spec.md#fr-003
  const handleDraft = useCallback(
    (edited: LiveDraft) => {
      setDraft(edited);
      if (captureGeneration === null) return;
      draftRevisionRef.current += 1;
      void commands.updateLiveDraft(
        captureGeneration,
        draftRevisionRef.current,
        edited,
      );
    },
    [captureGeneration],
  );

  const handleKeyboard = useCallback(
    (wanted: boolean) => {
      // The backend gives the keyboard only while this capture is still recording.
      if (wanted && captureGeneration === null) return;
      void commands.setOverlayKeyboard(captureGeneration ?? 0, wanted);
    },
    [captureGeneration],
  );

  // `session` re-runs this when a new Live session starts mid-load (e.g. a
  // retry during a cold load), since the reset doesn't change the other deps.
  useEffect(() => {
    if (modelLoadSlow && state === "streaming") setLoadNoticeShown(true);
  }, [modelLoadSlow, state, session]);

  // Each fresh streaming session starts pinned to the bottom, fade cleared.
  useEffect(() => {
    pinnedRef.current = true;
    setOverflowing(false);
  }, [session]);
  if (!isVisible && !extras.hasNotices) return null;
  const stack = extras.stack;

  // Re-pin when the user is within ~a line of the bottom; unpin otherwise.
  const handleStreamScroll = () => {
    const el = capRef.current;
    if (!el) return;
    pinnedRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= 16;
  };

  const fmtTime = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  const transcribingLabel = modelLoading
    ? t("overlay.loadingModel")
    : t("overlay.transcribing");

  // ---- Shared building blocks (one visual language for every overlay form) ----
  const waveform = (
    <div className={`swave ${captureReady ? "ready" : "arming"}`}>
      {levels.map((v, i) => (
        <i
          key={i}
          style={{
            height: `${Math.max(3, Math.min(18, 3 + Math.pow(v, 0.7) * 15))}px`,
          }}
        />
      ))}
    </div>
  );

  const cancelBtn = (
    <button
      className="sx"
      aria-label="cancel"
      onClick={() => commands.cancelOperation()}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M4 4 L12 12 M12 4 L4 12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );

  // @spec FR-001: Reset in the live listening row — .specs/features/025-reset-live-dictation/spec.md#fr-001
  const resetLabel = t("overlay.resetDictation");
  const resetButton = captureGeneration !== null && (
    <button
      type="button"
      className="sx sx-reset"
      aria-label={resetLabel}
      title={resetLabel}
      data-testid={`${extras.screen}-reset-dictation-button`}
      onClick={() => {
        // 026: the edit belongs to the discarded speech. The backend's serialized reset clears
        // it and refuses every edit up to this revision; previews wait for its clearing snapshot.
        setDraft(null);
        setStreamText({ committed: "", tentative: "" });
        pinnedRef.current = true;
        resetPendingRef.current = true;
        void commands.resetLiveDictation(
          captureGeneration,
          draftRevisionRef.current,
        );
      }}
    >
      <RotateCcw aria-hidden="true" />
    </button>
  );

  // Keep the waveform centered across the live pill and panel.
  const listeningRow = (showTimer: boolean, showReset: boolean) => (
    <div className="sbase">
      <div className="sbase-l">
        <span className={`sdot ${captureReady ? "ready" : "arming"}`} />
      </div>
      {waveform}
      <div className="sbase-r">
        {showTimer && (
          <span className="stimer" data-testid={`${extras.screen}-pill-timer`}>
            {fmtTime(elapsed)}
          </span>
        )}
        <div className="sbase-actions">
          {showReset && resetButton}
          {cancelBtn}
        </div>
      </div>
    </div>
  );

  // spinner (left) | label (center) | cancel (right) — same 3-zone grid as the
  // listening row, so the label is centered.
  const workingRow = (label: string, showCancel: boolean) => (
    <div className="sbase">
      <div className="sbase-l">
        <span className="sspinner" />
      </div>
      <span className="swork-label">{label}</span>
      <div className="sbase-r">{showCancel && cancelBtn}</div>
    </div>
  );

  // ---- Live overlay: a pill that sculpts open into a panel ----
  if (state === "streaming") {
    const hasText =
      streamText.committed.length > 0 || streamText.tentative.length > 0;
    const working = phase === "working";
    const editable = !working && captureReady && overlayAcceptsTyping();
    // While listening, a slow model load opens the panel with a notice where the
    // text would be, so speech that isn't transcribing yet doesn't look ignored.
    const loadingNotice = modelLoadSlow && !working && !hasText;
    // Keep the panel open whenever there's text — even while finalizing — so the
    // transcript stays put under a working spinner instead of collapsing and
    // squishing the text mid-stream. Only fall back to the small working pill
    // when there was no text to preserve.
    // Keep the controls in place when reset clears text during capture.
    const open =
      hasText ||
      (!working && (loadingNotice || loadNoticeShown || hasShownText));
    const collapsed = working && !hasText;

    return (
      <IndicatorStack {...stack} form="live">
        <div
          key={session}
          data-testid={`${extras.screen}-pill`}
          className={`scard ${open ? "open" : ""} ${collapsed ? "working" : ""} ${
            isVisible ? "" : "leaving"
          }`}
        >
          <div className="stext">
            <div className="stext-clip">
              <div
                className={`stext-cap ${overflowing ? "overflowing" : ""}`}
                ref={capRef}
                onScroll={handleStreamScroll}
              >
                {loadingNotice ? (
                  <p>
                    <span className="sloading">
                      {t("overlay.loadingModel")}
                    </span>
                  </p>
                ) : (
                  // 026: the transcript is a field the user can edit before insertion.
                  <LiveTranscriptField
                    snapshot={snapshotText(
                      streamText.committed,
                      streamText.tentative,
                    )}
                    draft={draft}
                    editable={editable}
                    label={t("overlay.liveTranscript")}
                    testId={`${extras.screen}-live-transcript`}
                    onDraft={handleDraft}
                    onKeyboard={handleKeyboard}
                  />
                )}
              </div>
            </div>
          </div>
          {working
            ? workingRow(
                workKind === "polishing"
                  ? t("overlay.processing")
                  : transcribingLabel,
                true,
              )
            : listeningRow(open, true)}
        </div>
      </IndicatorStack>
    );
  }

  // ---- Minimal overlay: exactly one row at a time — waveform (recording), or a
  // spinner + label (transcribing / processing). Never both. The pill animates its
  // width between them; the cancel button is in both rows so it stays put.
  const working = state === "transcribing" || state === "processing";
  const workLabel =
    state === "processing" ? t("overlay.processing") : transcribingLabel;

  return (
    <IndicatorStack {...stack} form="compact">
      <div
        className={`scard compact ${working && isVisible ? "cworking" : ""}`}
        data-testid={`${extras.screen}-pill`}
      >
        {working
          ? workingRow(workLabel, true)
          : listeningRow(withDestination, false)}
      </div>
    </IndicatorStack>
  );
};

export default RecordingOverlay;
