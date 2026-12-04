# Changelog

## 2026-12-04 — Bugfix: edited Chinese preview duplicated by the converted final text (PR #18 review)

- **Type:** Bugfix
- **Spec modified:** Yes. The text ownership, AC-005, an edge case and a QE row are updated.
- **Code modified:** `src-tauri/src/managers/transcription.rs`, `src-tauri/src/live_draft/{mod.rs,model.rs,model_tests.rs}`, version sources (0.11.2)
- **AC impacted:** AC-005
- **Author:** Claude Code (implementation)

ChatGPT's live preview is never script-converted, and a local preview stays raw until its language is detected. The final text was converted (for example `國際` to `国际`) before it was aligned with the raw anchor, so the covered speech was appended again after the user's edit. `post_process_dictation_text` now also converts the anchor with the final text's variety and script, and `live_draft::compose_in_script` keeps whichever anchor, displayed or converted, has the lower native alignment cost (the displayed one on a tie, and the converted one past the alignment bound only on an exact match). OpenCC is not idempotent, so an anchor the local preview already converted is never converted a second time. The user's text stays verbatim, and the tail is still cut from the whole converted text, so phrase rules apply. Untouched and non-Chinese dictations keep their previous behavior.

## 2026-12-04 — Bugfix: typed draft kept when the stop has no audio (PR #18 review)

- **Type:** Bugfix
- **Spec modified:** Yes. AC-008, a Gherkin scenario, the stop branch of the flowchart, FR-004, an edge case and a QE row are added.
- **Code modified:** `src-tauri/src/{actions.rs,dictation_output_tests.rs}`, version sources (0.11.1)
- **AC impacted:** AC-005, AC-007, AC-008
- **Author:** Claude Code (implementation), Codex (verification)

With VAD, a reset followed by typing without speaking left no audio sample, so the stop abandoned the dictation and lost the typed text. The stop now cancels the decoder and delivers a non-blank sealed draft through the usual output, with a text-only history entry. Both output paths share one delivery helper. A cancellation still wins, and an empty or untouched recording is still abandoned.

## 2026-12-04 — Fix: independent review findings

- **Type:** Fix
- **Spec modified:** Yes. The text ownership, heuristic limit and reset ordering are clarified, and AC-002, AC-005, AC-006, AC-007 and FR-003 to FR-005 are updated.
- **Code modified:** `src-tauri/src/{transcription_coordinator.rs,actions.rs,overlay_keyboard.rs,lib.rs,dictation_output_tests.rs}`, `src-tauri/src/live_draft/{mod.rs,model.rs,store_tests.rs}`, `src-tauri/src/commands/overlay.rs`, `src-tauri/src/managers/{audio.rs,transcription.rs}`, `src/overlay/RecordingOverlay.tsx`, `src/bindings.ts`, `tests/{edit-live-transcript,reset-live-dictation}.spec.ts`
- **AC impacted:** AC-002, AC-005, AC-006, AC-007
- **Author:** Claude Code (implementation), Codex (verification)

The reset clears the draft inside the coordinator's serialized effect. On stop, Handy composes the draft with the unprocessed final text. Edited dictations log metadata only. The keyboard request checks the capture on the main thread. The macOS webview accepts the first click and the field uses higher-contrast selection and focus in both themes.

## 2026-12-04 — Feature: Edit the live transcript before insertion

- **Type:** Feature
- **Spec modified:** Yes (new spec and plan)
- **Code modified:** `src/overlay/{live-draft-model.ts,live-draft-cases.json,live-transcript-field.tsx,RecordingOverlay.tsx,RecordingOverlay.css}`, `src/bindings.ts`, 26 locale files, `src-tauri/src/live_draft/*`, `src-tauri/src/{actions.rs,overlay.rs,overlay_indicator.rs,overlay_keyboard.rs,lib.rs}`, `src-tauri/src/commands/overlay.rs`, `src-tauri/src/managers/{audio.rs,transcription.rs}`, `tests/{edit-live-transcript,reset-live-dictation}.spec.ts`, version sources (0.11.0)
- **AC impacted:** AC-001 to AC-007
- **Author:** Claude Code (implementation), Codex (verification)

The live transcript becomes an editable field on macOS. Once the user edits it, the words they saw are theirs. Later snapshots and the final text only append the words dictated after them, and the stop delivers that composition through the usual output. Read the [spec](spec.md) and the [implementation and limits](implementation.md).
