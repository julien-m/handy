# Edit the live transcript before insertion

- **Feature:** 026
- **Branch:** `codex/handy-edit-live-transcript`
- **Date:** 2026-12-04
- **Status:** Implemented
- **Input:** Julien: in the live transcript, while the text appears as it does with ChatGPT, select any word and replace it by typing, as in an input field, before the text is inserted. Speech that continues must always be added at the end, whatever is selected. The behavior is shared by ChatGPT and by the local models that already show a live preview. Models without a live preview are out of scope.
- **Extends:** [022](../022-transcribe-while-recording/spec.md), [024](../024-transcription-engine/spec.md), [025](../025-reset-live-dictation/spec.md), the output pipeline of [006](../006-destination-application/spec.md).

## Reconciliation semantics

The engine publishes cumulative snapshots: `committed` plus `tentative`, read as one text `S` (`committed + " " + tentative`). A later snapshot may rewrite the tentative words, and ChatGPT's final text may differ in case and punctuation from its live segments.

- **Untouched:** without an edit the field shows `S` and the stop delivers the engine's final text, exactly as before.
- **Edit:** each manual change of the field records the draft `{anchor: S_shown, text: field}`. `S_shown` is the snapshot whose words the field showed when the user typed. Every word of that snapshot now belongs to the user, including words the user removed, so deletions persist.
- **New speech:** a later snapshot or the final text `F` contributes only its *new tail*: the words after the part aligned with `anchor`. The field shows, and the stop delivers, `text ⊕ tail(anchor, F)`. The tail is appended at the end whatever the selection or caret.
- **Alignment:** both texts are split into tokens: runs of non-space characters, with each character of an unspaced script (Han, kana, Thai, Lao, Khmer, Myanmar) on its own. Tokens compare by their lowercase letters and digits, or by themselves when they have none. After the longest common prefix, a word-level edit distance aligns the rest of the anchor with a prefix of the snapshot. Inserting or deleting a token costs 1. Replacing it costs 1 when the two tokens are similar (character distance at most half the longer one), else 2. The tail starts after the longest snapshot prefix with the minimal cost. A revised hypothesis is therefore consumed rather than repeated, and a really new word is never swallowed by a dissimilar one.
- **Join:** the tail follows the draft after one space, except when the draft is empty or already ends with a space, or when either side of the join is an unspaced-script character.
- **Text ownership:** the user's text is delivered verbatim. The preview the user edited is the engine's raw text. A local preview converts the Chinese script once its language is known; ChatGPT's preview is never converted. The final text `F` is therefore aligned in its state after quote restoration, language evidence and script conversion, and the anchor is aligned either as displayed or converted with the same Chinese variety and script, whichever costs less in the native alignment (the displayed one on a tie), so the words it covers align in either script. The user's text itself is never converted. Alignment happens before word replacements, approximate correction, filler removal and normalization. Only the tail then goes through those later stages. A word that a replacement rewrites or a filter removes is never taken for new speech: with the preview `hello`, the edit `Hi` and the rule `hello → Bonjour`, the stop delivers `Hi`, not `Hi Bonjour`. Language evidence still reads the whole final text. This runs inside the existing final-text stages for both the live engine and the local fallback (`post_process_dictation_text`), so no second pipeline exists. An empty stream stays empty, so the local fallback still runs, and an accepted empty live final delivers the draft. When no transcription succeeds, the tail of the last preview goes through the same stages. The composition then enters the usual output: AI post-processing, history, paragraphs, capitalization, spacing, destination and recovery.
- **Heuristic limit:** the alignment works on words, not on audio. In practical cases a revised tentative word is consumed and never repeated: a case or punctuation change, a close spelling (`tomorow` → `tomorrow`), or an inserted or removed word. A rewrite of the last anchor words into dissimilar words of different length can still leave one word duplicated or dropped at the join. Examples are an expansion (`gonna` → `going to`), a merge or split around the edit, and a number written as words. More than 40 000 alignment cells fall back to a positional cut.
- **Reset ordering:** the reset command carries the overlay's draft revision at the click. The coordinator serializes it with the stop. Its reset effect clears the draft and fences every revision up to that one in the same step that accepts the audio cut, so a stop queued behind it never seals the discarded edit. An older edit that arrives late is refused, and an edit typed after the click (a newer revision) is kept. The overlay drops previews until the reset's clearing snapshot, which the backend emits at the audio cut, so no new edit anchors on the discarded speech.

## User story — correct a word while speaking (P1)

```gherkin
Feature: Edit the live transcript
  Scenario: Replace a word and keep speaking
    Given the live overlay shows "send the report to Mark"
    When the user selects "Mark" and types "Marc"
    And the user keeps speaking "tomorrow morning"
    Then the field shows "send the report to Marc tomorrow morning"
    And the caret and selection of the user are kept while the words arrive
    When the user stops the dictation
    Then "send the report to Marc tomorrow morning" is inserted in the destination

  Scenario: The engine revises a word the user already saw
    Given the user edited the field while its last word was the tentative "sad"
    When the engine revises "sad" to "sat" and adds "down"
    Then only "down" is appended to the edited text

  Scenario: A deletion survives later snapshots
    Given the user deleted "um" from the field
    When new snapshots still contain "um"
    Then "um" is not shown again and is not inserted

  Scenario: Reset discards the draft
    Given the user edited the field
    When the user resets the dictation and dictates a new phrase
    Then the field shows only the new phrase and the stop inserts only it

  Scenario: Typed text is delivered when no audio was kept
    Given the user reset the dictation with VAD on
    And the user typed "send the report to Marc" without speaking
    When the user stops the dictation
    Then "send the report to Marc" goes through the usual output without audio
    And history keeps it as a text-only entry and it is inserted in the destination

  Scenario: Cancel inserts nothing
    Given the user edited the field
    When the user cancels the dictation
    Then nothing is inserted and the target application has the keyboard again
```

```mermaid
flowchart TD
  A[Snapshot S arrives] --> B{Draft?}
  B -- No --> C[Field shows S]
  B -- Yes --> D["Field shows text ⊕ tail(anchor, S)"]
  E[User edits the field] --> F["Draft = {anchor: S shown, text: field}"]
  F --> D
  G["Reset (revision at the click)"] --> H[Coordinator: audio cut accepted, draft cleared and fenced] --> C
  I[Stop] --> J[Keyboard given back, draft sealed]
  J --> O{Audio samples kept?}
  O -- "No, draft holds text" --> P[Decoder cancelled, draft delivered text-only]
  P --> N
  O -- "No, no draft or blank draft" --> Q[Abandoned as before]
  O -- Yes --> K{Final text F}
  K -- engine or local fallback --> L["text ⊕ process(tail(anchor, F raw))"]
  K -- failure --> M["text ⊕ process(tail(anchor, last preview))"]
  L --> N[Usual output: AI, history, paste]
  M --> N
```

## Acceptance criteria

- **AC-001:** In the Live overlay of a streaming engine (ChatGPT or a local live model), the transcript is a labelled, native multi-line field. It looks like the current text and grows up to the current maximum height, then scrolls. On macOS it accepts native selection and typing while the dictation listens; it is read-only while finalizing and on other platforms.
- **AC-002:** The field never takes the keyboard by itself. The overlay takes it only after the user clicks or tabs into the field, and gives it back to the application in front when the field loses focus, when the dictation stops, when it is cancelled, and when the overlay hides. The stop and cancel shortcuts keep their roles. A keyboard request names its capture generation, which is checked again on the main thread right before the panel becomes key. The stop and the cancellation retire the generation before they queue the release, so a late request never keeps the keyboard after them.
- **AC-003:** Incoming snapshots never move the caret, the selection or the scroll position of the user, and they wait while an input method is composing.
- **AC-004:** After an edit, new speech appears only at the end following the reconciliation semantics: no duplicated revised word, no dropped new word and no reappearing deleted word in the field or in the inserted text.
- **AC-005:** At stop, an edited dictation delivers `text ⊕ process(tail(anchor, F_raw))` through the existing output. `F_raw` is the final text before replacements, correction and filters; `text` is never rewritten. This applies to ChatGPT's final text and to the local fallback, including a converted Chinese script: with ChatGPT's preview `國際` edited to `國際會議` and Simplified output, the stop delivers `國際會議`, and only later speech is appended in Simplified. If no transcription succeeds, it delivers the draft with the processed tail of the last preview instead of failing. AI post-processing, history and recovery receive this composition.
- **AC-006:** Reset discards the draft within the coordinator's serialized reset effect, before any later stop, fencing every revision up to the overlay's revision at the click. Draft updates are fenced by capture generation and a revision that only increases. An update from before a reset, from another dictation or from after the stop is ignored. Previews of the discarded speech are not shown before the reset's clearing snapshot.
- **AC-007:** Unedited dictations, models without a live preview, and the compact overlay behave as before. Logs never contain the draft: an edited dictation logs only its timing and length.
- <a id="ac-008"></a>**AC-008:** When the stop keeps no audio sample (VAD after a reset, the user typed without speaking) and the sealed draft holds non-blank text, the decoder is cancelled and the draft goes through the same output as an edited dictation: AI post-processing, a text-only history entry without WAV, paragraphs, destination and recovery. A cancellation still takes precedence. A recording without audio and without a draft, or with a blank draft, is abandoned as before. Only the draft's length is logged.

## Functional requirements

- <a id="fr-001"></a>**FR-001:** Shared reconciliation model, identical in TypeScript and Rust and checked against the same cases (AC-004, AC-005).
- <a id="fr-002"></a>**FR-002:** Live transcript field with preserved caret, selection, scroll and composition (AC-001, AC-003).
- <a id="fr-003"></a>**FR-003:** Fenced draft store fed by the overlay, cleared by the coordinator's serialized reset effect, sealed at the stop (AC-006).
- <a id="fr-004"></a>**FR-004:** The final-text stages compose the delivered text from the sealed draft and the unprocessed final text (or the last preview), processing only the tail (AC-005, AC-007). A stop without audio delivers a non-blank draft text-only through the same output (AC-008).
- <a id="fr-005"></a>**FR-005:** macOS overlay keyboard taken on user request for the current capture generation, rechecked on the main thread, and given back before any insertion (AC-002).

## Edge cases

- The user types before any speech: the anchor is empty, so every later word is appended.
- The user empties the field and stops: nothing is inserted.
- The user resets, then only types while VAD keeps no audio: the typed text is still delivered, with a text-only history entry (AC-008).
- A keystroke that reaches Handy after the stop shortcut is not included. Updates are accepted until the stop invalidates the capture.
- OpenCC is not idempotent (`万里` → `萬里` → `萬裡`, `乾清宮` → `乾清宫` → `干清宫`), so an anchor the local preview already converted is never forced through a second conversion: an exact displayed prefix is kept, and a revised final text (`黃河萬里` against `長河萬里`) keeps the cheaper displayed alignment. When the alignment exceeds its bound, the converted anchor is used only on an exact match.
- Word replacement rules, correction and filler removal are not applied to the user's text. A rule phrase spanning the join is not replaced.
- A reset that the coordinator refuses (the dictation is already stopping) leaves the overlay's preview suppression in place until finalizing starts.
- Unedited previews are cosmetic as before. Only an edited draft makes the preview part of the output.
- Feature 014 keys pressed alone (Option left, Control left) keep their global meaning while the field is focused.
- Windows and Linux keep a read-only field. Their overlay windows cannot take the keyboard without activating Handy.

## Screens

The field reuses the existing Live panel geometry and type. No mockup change is required. The Playwright test drives the listening, edited, reset and finalizing states.

## QE analysis

| Dimension | Risk | Evidence | Boundary |
|---|---|---|---|
| Reconciliation | High: duplicated or lost words | Shared cases run by the Bun and Rust tests | Automated |
| Fencing and races | High: stale draft delivered | Rust store tests (accepted reset then immediate stop with a delayed old edit, edit after the click, after stop), coordinator reset effect with revision, Playwright stale preview before the cut | Automated |
| Text stages | High: a rewritten word comes back | Real pipeline tests: replacement in the prefix and in the tail, filler kept in the draft and removed from the tail | Automated |
| Chinese script | High: covered speech appended again in the converted script | `transcription.rs` tests: ChatGPT evidence with an unconverted Traditional anchor (`zh-Hans`, `zh`, `auto`), a phrase-rule tail, a Taipei Traditional local preview before and after detection, double-conversion regressions (`万里`, `一出来`, `乾清宮`, `黃河萬里` revised to `長河萬里`), the tie and bounded cases of the model, Japanese and `AsTranscribed` controls | Automated |
| UI field | Medium: caret jumps, lost IME text | Playwright: typing while updates arrive, selection replaced, reset | Automated (simulated IPC) |
| Native keyboard | High: overlay steals the keyboard or the paste | macOS: start without focus, click to type, stop and cancel return the keyboard, paste reaches the target | Native macOS check by Codex |
| Output | High: edits lost | Composition at stop feeds `deliver` | Rust tests and native dictation |
| Output without audio | High: typed text lost after a reset with VAD | `draft_without_audio` decision and `deliver` with the recorded ports: history and paste keep the draft, empty or untouched recordings abandoned; AI and cancellation reuse the covered `deliver` path | Rust tests; stop branch by native check (Codex) |
