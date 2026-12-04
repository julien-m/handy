import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { LiveDraft } from "@/bindings";
import { displayText } from "./live-draft-model";
import "./live-transcript-field.css";

interface LiveTranscriptFieldProps {
  /** Latest engine snapshot (committed and tentative words as one text). */
  snapshot: string;
  /** The user's edit, or `null` while the transcript is untouched. */
  draft: LiveDraft | null;
  /** Typing is accepted (macOS, listening); otherwise the field is read-only. */
  editable: boolean;
  label: string;
  testId: string;
  /** A manual change: the field's text with the snapshot it was shown with. */
  onDraft: (draft: LiveDraft) => void;
  /** The field wants the keyboard (focused) or gives it back. */
  onKeyboard: (wanted: boolean) => void;
}

// @spec FR-002: Editable live transcript field — .specs/features/026-edit-live-transcript/spec.md#fr-002
/**
 * The live transcript as a native, labelled text field. It never focuses itself. Its value is
 * written only imperatively, including the first one, so an untouched field keeps the user's
 * caret too. Snapshots that arrive while the user edits only append at the end: the value is
 * replaced only when it differs, then the user's selection, caret and scroll are restored, and
 * nothing is applied during an input method composition (it is applied when the composition
 * ends). Its height follows its content through a hidden copy of the text, so the panel's
 * scroll region bounds it.
 */
export const LiveTranscriptField: React.FC<LiveTranscriptFieldProps> = ({
  snapshot,
  draft,
  editable,
  label,
  testId,
  onDraft,
  onKeyboard,
}) => {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const composingRef = useRef(false);
  // The snapshot whose words the field currently shows: the anchor of the next edit.
  const shownSnapshotRef = useRef(snapshot);
  const text = displayText(draft, snapshot);
  const latestRef = useRef({ snapshot, text });
  latestRef.current = { snapshot, text };
  // The field's text while an input method composes (the draft waits for its end).
  const [composingText, setComposingText] = useState<string | null>(null);
  // A typed edit reaches the draft synchronously, so `text` sizes the field otherwise.
  const sizingText = composingText ?? text;

  const applyLatest = useCallback(() => {
    const field = fieldRef.current;
    if (!field || composingRef.current) return;
    const latest = latestRef.current;
    shownSnapshotRef.current = latest.snapshot;
    if (field.value !== latest.text) {
      const { selectionStart, selectionEnd, selectionDirection, scrollTop } =
        field;
      const focused = document.activeElement === field;
      field.value = latest.text;
      if (focused) {
        const end = latest.text.length;
        field.setSelectionRange(
          Math.min(selectionStart, end),
          Math.min(selectionEnd, end),
          selectionDirection ?? "none",
        );
      }
      field.scrollTop = scrollTop;
    }
  }, []);

  useLayoutEffect(() => applyLatest(), [applyLatest, text, snapshot]);

  // A click elsewhere in the overlay may give it the keyboard; only the field keeps it.
  useEffect(() => {
    if (!editable) return;
    const onWindowFocus = () => {
      requestAnimationFrame(() => {
        if (document.activeElement !== fieldRef.current) onKeyboard(false);
      });
    };
    window.addEventListener("focus", onWindowFocus);
    return () => window.removeEventListener("focus", onWindowFocus);
  }, [editable, onKeyboard]);

  const emitDraft = (field: HTMLTextAreaElement): LiveDraft => {
    const edited = { anchor: shownSnapshotRef.current, text: field.value };
    onDraft(edited);
    return edited;
  };

  return (
    <div className="stext-field" data-value={`${sizingText} `}>
      <textarea
        ref={fieldRef}
        aria-label={label}
        data-testid={testId}
        // No `defaultValue`: React 18 reassigns it on every commit, and while the field is
        // untouched the browser then replaces the value itself and resets the caret and
        // selection (to the start) before `applyLatest` can preserve them. `applyLatest` is
        // the only writer, from the first layout effect on.
        readOnly={!editable}
        rows={1}
        spellCheck={false}
        onInput={(event) => {
          if (composingRef.current) {
            setComposingText(event.currentTarget.value);
            return;
          }
          emitDraft(event.currentTarget);
        }}
        onCompositionStart={(event) => {
          composingRef.current = true;
          setComposingText(event.currentTarget.value);
        }}
        onCompositionEnd={(event) => {
          composingRef.current = false;
          setComposingText(null);
          // Snapshots deferred during the composition append to the new draft.
          const edited = emitDraft(event.currentTarget);
          const { snapshot: latestSnapshot } = latestRef.current;
          latestRef.current = {
            snapshot: latestSnapshot,
            text: displayText(edited, latestSnapshot),
          };
          applyLatest();
        }}
        onFocus={() => {
          if (editable) onKeyboard(true);
        }}
        onBlur={() => onKeyboard(false)}
      />
    </div>
  );
};
