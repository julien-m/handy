# Reset a live dictation implementation plan

Keep the recording lifecycle in the shortcut coordinator. Apply the cutoff on the capture consumer, which owns both the WAV buffer and the live audio feed.

```mermaid
sequenceDiagram
  participant UI as Live overlay
  participant C as Coordinator
  participant A as Capture consumer
  participant S as Stream worker
  UI->>C: Reset active dictation
  C->>A: Enqueue capture cutoff
  A->>A: Acknowledge the producer boundary and clear the audio prefix
  A->>S: Advance preview generation and enqueue decoder reset
  A-->>UI: Empty preview
  A->>S: Feed newly captured audio
```

- **Rust capture and coordinator:** Serialize reset with start and stop. Validate the capture identity and the live overlay mode at the recording manager. Reuse the device, recording state, cue and destination. Share the producer boundary with Stop. Clear the ring prefix, resampler, VAD and saved samples in the consumer before it can process fresh audio. On input loss, finish without salvaging the discarded prefix.
- **Rust transcription:** Queue reset ahead of new audio for both engines. Invalidate previous preview callbacks under the same lock as publication. Avoid logging dictated text. Fall back through the existing batch path on stream failure.
- **React/Tauri:** Reuse the live listening row and control styling. Register a typed command and translate the button's name. Keep the two buttons in an aligned group; test the command and clearing preview.
- **Constitution check:** Preserve existing capture, engine and UI boundaries, avoid new settings or persistence changes, and verify the feature through capture and overlay tests.
