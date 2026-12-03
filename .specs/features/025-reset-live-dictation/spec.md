# Reset a live dictation

- **Feature:** 025
- **Branch:** `codex/handy-reset-dictation`
- **Date:** 2026-12-03
- **Status:** Implemented
- **Input:** Add a reset control beside cancel in the live transcript. Clear the current dictation and keep listening.

## User story

While dictating with the live overlay, I can restart what I am saying without operating the recording shortcut again.

```gherkin
Scenario: Restart while listening
  Given the live overlay is recording the first phrase
  When I click Reset dictation and dictate a second phrase
  Then the first phrase disappears from the preview
  And the recording continues in the same session
  When I stop the recording
  Then the inserted text and saved recording contain only the second phrase
```

```mermaid
flowchart LR
  A[Listen and preview] --> B[Reset dictation]
  B --> C[Clear audio and preview]
  C --> A
  A --> D[Stop and deliver retained speech]
  A --> E[Cancel dictation]
```

## Acceptance criteria

- **AC-001:** Given the live overlay is listening, a labeled reset control sits beside cancel and clears the preview while capture continues. The reset control is absent during finalization and in the minimal overlay.
- **AC-002:** Given one or more resets, late preview updates from discarded speech are suppressed. Final insertion, history audio and batch fallback use only speech after the latest reset.
- **AC-003:** Given a reset followed immediately by stop or cancel, the original stop or cancel shortcut semantics apply, and discarded speech never reaches output.

## Functional requirements

- <a id="fr-001"></a>**FR-001:** The live listening row offers a localized reset action (AC-001).
- <a id="fr-002"></a>**FR-002:** The recorder cuts buffered and processed audio while the coordinator preserves the current session and shortcut owner (AC-002, AC-003).
- <a id="fr-003"></a>**FR-003:** The stream worker starts a fresh decoder session and suppresses retired preview updates across local and remote engines (AC-001, AC-002).

If the microphone disappears before the cutoff can complete, Handy ends the
recording through its input-loss path and discards the old audio.

## Screens

The feature extends the existing live listening overlay. The test drives the listening, reset and finalization states.

## QE analysis

The main regression risk is delivering discarded speech from the recorder, decoder or an in-flight preview update. Test the capture cutoff, preview generation and control against these boundaries. Check the installed app separately.
