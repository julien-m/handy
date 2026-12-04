# Edit the live transcript: implementation plan

The overlay owns the editable field and the display composition. The backend owns the fenced draft, the keyboard of the native panel and the composition at the stop. Both sides share one reconciliation algorithm, and the same JSON cases test both.

```mermaid
sequenceDiagram
  participant U as User
  participant O as Overlay field
  participant D as Draft store
  participant K as Panel keyboard
  participant T as Stream worker
  participant S as Stop
  T-->>O: Snapshot S (preview generation fenced)
  U->>O: Click the field
  O->>K: set_overlay_keyboard(capture, true), generation rechecked on the main thread
  U->>O: Type
  O->>D: update_live_draft(capture, revision, {anchor, text})
  T-->>O: Later snapshot, shown as text ⊕ tail
  U->>S: Stop shortcut
  S->>S: Retire the capture generation
  S->>K: Give the keyboard back
  S->>D: Seal the draft of this capture
  S->>T: Finalize (or local fallback) with the draft
  T->>T: Script stage, align raw F with the anchor, process only the tail
  S->>S: deliver (AI, history, paste)
```

```mermaid
sequenceDiagram
  participant O as Overlay
  participant C as Coordinator thread
  participant A as Audio
  participant D as Draft store
  O->>O: Drop previews until the clearing snapshot
  O->>C: reset_live_dictation(capture, revision at the click)
  C->>A: reset_recording (cut accepted?)
  C->>D: reset(capture, revision): clear and fence
  A-->>O: Clearing snapshot at the cut
  O->>C: Stop shortcut (queued behind the reset)
  C->>D: take_for(capture): no discarded edit
```

```mermaid
stateDiagram-v2
  [*] --> Untouched
  Untouched --> Edited: user edit (revision n)
  Edited --> Edited: user edit (revision n+1)
  Edited --> Untouched: coordinator reset effect (fences revisions up to n)
  Untouched --> Sealed: stop
  Edited --> Sealed: stop
  Sealed --> [*]: composed and delivered
```

```gherkin
Feature: Draft fencing
  Scenario: Late update after the stop
    Given the stop invalidated capture 7
    When an update for capture 7 arrives
    Then it is ignored
  Scenario: Accepted reset, immediate stop, delayed old edit
    Given the overlay sent edits up to revision 4 and clicked reset
    And the coordinator accepted the reset with revision 4
    When the edit of revision 4 arrives late and the stop follows at once
    Then the edit is ignored and the stop seals no draft
```

## Steps

- **Model (FR-001):** Add `src/overlay/live-draft-model.ts` and `src-tauri/src/live_draft/model.rs`. Both implement tokenization, alignment and join. The cases live in `src/overlay/live-draft-cases.json`.
- **Store (FR-003):** `live_draft::LiveDraftStore` keeps one slot `{capture, revision, draft}`. It accepts an update only while the capture is current and its revision is newer. `reset(capture, revision)` clears it and fences up to that revision unless a newer edit is already stored. `take_for(capture)` seals the slot at the stop.
- **Reset (FR-003):** `reset_live_dictation(capture, draft_revision)` → `Command::Reset` → `Effect::Reset`. On the coordinator thread, `reset_recording` returns whether the cut was accepted, and only then is `LiveDraftStore::reset` called. A stop is a later effect on the same thread. The overlay sends no separate tombstone. It drops non-empty previews until the empty snapshot that `StreamRouter::reset` emits at the cut, or until finalizing.
- **Commands:** `update_live_draft` and `set_overlay_keyboard(capture, wanted)` in `commands/overlay.rs`, registered with specta.
- **Stop (FR-004):** `TranscribeAction::stop` reads the capture before the readiness invalidation, gives the keyboard back, then seals the draft. It passes the draft to `finalize_stream` and `transcribe_dictation`. Their shared `post_process_dictation_text` aligns the raw text after the script stage and runs replacements, correction, fillers and normalization on the tail only (`live_draft::compose_with`). An empty stream stays empty so the fallback still runs. `with_live_draft` maps an accepted empty final to the draft, and a failure to `TranscriptionManager::edited_preview_text` (the last preview through the same stages). An edited dictation logs only timing and length.
- **Keyboard (FR-005):** The macOS panel can become key only when asked. `becomesKeyOnlyIfNeeded` is set and every show uses `orderFrontRegardless`, never Tauri's `makeKeyAndOrderFront`. `take(capture)` checks the capture generation again inside the main-thread `with_webview` callback, right before `makeKeyWindow`, then makes the webview first responder. The stop and the cancellation retire the generation before they queue `release` on the main thread, so a take queued after a release does nothing and a take that ran before it is undone. `release` orders the key panel out and in again, so the frontmost application gets the keyboard back. Hide and stop call `release`. Other platforms do nothing.
- **Field (FR-002):** `LiveTranscriptField` is a labelled `textarea` in the existing cap. It sizes itself to its content and preserves the selection, caret and scroll on updates. It defers updates during IME composition and is read-only unless it is editable. Its focus ring stays inside the panel padding.

## Constitution and conventions check

- The capture, engine, output and destination boundaries stay as they were. The draft only replaces the text handed to `deliver`.
- Stale work is fenced by an active generation and a monotonic revision.
- Logs report lengths or outcomes only, never the draft.
- No new setting or persistence.

## Tests

- Bun: `src/overlay/live-draft-model.test.ts` runs the shared cases and display composition.
- Rust:
  - Model cases from the same JSON.
  - Store fencing: an accepted reset followed by an immediate stop with a delayed old edit, an edit made after the click, a reset of a new capture.
  - The coordinator reset effect carrying the revision.
  - The real text pipeline with a draft (`dictation_output_tests.rs`): a replacement in the prefix and in the tail, a filler kept in the draft and removed from the tail, and a draft with no new words.
  - `with_live_draft` mapping.
- Playwright: `tests/edit-live-transcript.spec.ts` covers:
  - typing while updates arrive, selection replacement, appended speech and draft commands;
  - one reset command with its revision;
  - a stale preview dropped before the cut's clearing snapshot;
  - the keyboard request with its capture.
- Native macOS: Codex checks the keyboard handoff and the final insertion.

## Risks

- The native panel APIs are used through `msg_send` and need a native check.
- The alignment is quadratic in the unmatched suffix, so it is capped. Beyond 40 000 cells, the snapshot tokens beyond the anchor's length are treated as new.
