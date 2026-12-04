//! Recording indicator surface commands (005, 006, 007): the indicator reports the extent its
//! prompt pill, destination badge, menus and notices need, and holds the window up while a
//! notice must stay visible. Those commands never focus or activate the overlay window; only
//! `set_overlay_keyboard`, on the user's click in the live transcript (026), gives it the
//! keyboard without activating Handy.
use crate::live_draft::{LiveDraft, LiveDraftStore};
use crate::managers::audio::AudioRecordingManager;
use crate::transcription_coordinator::TranscriptionCoordinator;
use std::sync::Arc;
use tauri::{AppHandle, State};

/// Request a fresh transcript while the coordinator keeps the recording active.
/// `draft_revision` is the overlay's live draft revision at the click (026): the same
/// serialized reset clears the draft and refuses every older edit, before any later stop.
#[tauri::command]
#[specta::specta]
pub fn reset_live_dictation(
    coordinator: State<'_, TranscriptionCoordinator>,
    capture_generation: u64,
    draft_revision: u64,
) {
    coordinator.reset_dictation(capture_generation, draft_revision);
}

// @spec FR-003: Overlay draft updates are fenced — .specs/features/026-edit-live-transcript/spec.md#fr-003
/// Record the live transcript the user edited (`None`: the edit was undone) for the capture in
/// progress. `revision` increases with every update of that capture; an older or late update is
/// ignored. The text is never logged.
#[tauri::command]
#[specta::specta]
pub fn update_live_draft(
    store: State<'_, LiveDraftStore>,
    recording: State<'_, Arc<AudioRecordingManager>>,
    capture_generation: u64,
    revision: u64,
    draft: Option<LiveDraft>,
) {
    let accepted = store.record(capture_generation, revision, draft, |generation| {
        recording.is_recording_readiness_current(generation)
    });
    if !accepted {
        log::debug!("Live draft update {revision} ignored: stale or after the stop");
    }
}

// @spec FR-005: Keyboard only on user request — .specs/features/026-edit-live-transcript/spec.md#fr-005
/// Give the overlay the keyboard while the user edits its transcript field (`true`, only while
/// `capture_generation` is the recording in progress, checked again on the main thread), or
/// hand it back to the application in front (`false`, with the same main-thread check). A
/// request of a retired capture does nothing either way: the stop, the cancellation and the
/// hide already released the keyboard, and a newer capture keeps it. Only macOS can type in
/// the overlay without activating Handy; elsewhere this does nothing.
#[tauri::command]
#[specta::specta]
pub fn set_overlay_keyboard(
    app: AppHandle,
    recording: State<'_, Arc<AudioRecordingManager>>,
    capture_generation: u64,
    wanted: bool,
) {
    if !recording.is_recording() || !recording.is_recording_readiness_current(capture_generation) {
        log::debug!(
            "Overlay keyboard request ignored: capture {capture_generation} is not current"
        );
        return;
    }
    if wanted {
        crate::overlay::take_keyboard(&app, capture_generation);
    } else {
        crate::overlay::release_keyboard_for(&app, capture_generation);
    }
}

#[tauri::command]
#[specta::specta]
/// Grow (or shrink back) the overlay window to `width` × `height` logical points, never below
/// the base size of the current indicator form; the window stays anchored to its screen edge.
pub fn set_overlay_extent(app: AppHandle, width: f64, height: f64) {
    crate::overlay::set_overlay_extent(&app, width, height);
}

#[tauri::command]
#[specta::specta]
/// Keep the overlay up for `duration_ms` (capped at 15 s) so a notice stays visible after the
/// dictation ended; `0` ends the hold. Ignored when the overlay style is none.
pub fn hold_overlay_for_notice(app: AppHandle, duration_ms: u32) {
    crate::overlay::hold_overlay_for_notice(&app, duration_ms);
}
