# Changelog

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
