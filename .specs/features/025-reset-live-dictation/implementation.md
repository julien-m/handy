# Implementation and checks

| Requirement | Implementation | Evidence |
|---|---|---|
| FR-001 / AC-001 | The [live overlay](../../../src/overlay/RecordingOverlay.tsx) shows a translated reset button next to cancel when capture is ready. It keeps an open panel stable during reset. | The [Playwright test](../../../tests/reset-live-dictation.spec.ts) checks command and capture identity, empty preview, continuing capture display and absence of the action outside live listening. Tauri IPC is simulated. |
| FR-002 / AC-002 / AC-003 | The [coordinator](../../../src-tauri/src/transcription_coordinator.rs) serializes reset with shortcuts. The [audio manager](../../../src-tauri/src/managers/audio.rs) validates the capture identity. The [recorder](../../../src-tauri/src/audio_toolkit/audio/recorder.rs) clears its ring prefix, resampler, VAD and WAV buffer at the acknowledged producer boundary. | The [recorder tests](../../../src-tauri/src/audio_toolkit/audio/recorder/reset_tests.rs) check a producer boundary at each reset, retained samples at stop and refusal to salvage an unprocessed prefix. The coordinator test checks the original shortcut ownership. |
| FR-003 / AC-001 / AC-002 | The [stream router and workers](../../../src-tauri/src/managers/transcription.rs) invalidate old preview emissions, replace the decoder and process later audio in FIFO order. | The router test exercises two consecutive resets and rejects stale preview callbacks. Local and remote decoder replacement were read in the independent review. |

The independent review was favorable after correcting the in-flight block, stale command and input-loss paths. The review did not execute a second live decoder or paste the result into a native target. Claude Design required reconnecting, so its visual validation is pending.


On 2026-12-03, the four reset-specific Rust tests passed. The wider recorder, shortcut coordinator, stream router and generated-binding selection passed 95 tests. The 112 existing indicator tests, the Chromium scenario, frontend lint, formatting and translation completeness for all 26 locales passed.

The signed macOS 0.10.0 bundle was installed at `/Applications/Handy.app`. Its binary matched the build, `codesign --verify --deep --strict` passed, its designated requirement matched the prior bundle, and the running instance answered a settings request.

Release Clippy completed with two existing Rust warnings.

The initial pre-commit check found stale convention fingerprints in the pinned LiveSpec catalogs. Read the [catalog refresh](../../conventions/catalog-refresh.md) for the local repair. The follow-up moved the reset tests into a dedicated module and made poisoned model-loading locks return a transcription error.
