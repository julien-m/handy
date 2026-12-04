//! Keyboard of the recording overlay (feature 026).
//!
//! The overlay never takes the keyboard by itself: it is shown without becoming key, and on
//! macOS its nonactivating panel becomes key only when the user clicks the live transcript
//! field (`take_keyboard`), so Handy is never activated and the application in front stays
//! the frontmost one. `release_keyboard` gives the keyboard back to that application; the stop,
//! a cancellation and the hide call it before any insertion. Windows and Linux overlays cannot
//! take the keyboard without activating Handy, so there the field stays read-only and these
//! functions only show the window.
use tauri::{AppHandle, Manager, WebviewWindow};

const OVERLAY_WINDOW: &str = "recording_overlay";

// @spec FR-005: Keyboard only on user request — .specs/features/026-edit-live-transcript/spec.md#fr-005
/// Make the overlay the keyboard target while it is visible and `capture_generation` is still
/// the recording in progress (the user focused its field).
///
/// Ordering with the stop and the cancellation: both invalidate the capture generation before
/// they queue [`release_keyboard`] on the main thread. The generation is checked again on the
/// main thread just before `makeKeyWindow`, so a take queued after that release finds the
/// capture retired and does nothing, and a take that ran before it is undone by it.
pub fn take_keyboard(app: &AppHandle, capture_generation: u64) {
    let Some(window) = app.get_webview_window(OVERLAY_WINDOW) else {
        return;
    };
    #[cfg(target_os = "macos")]
    {
        let Some(still_current) = capture_check(app, capture_generation) else {
            return;
        };
        macos::take(&window, still_current);
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (window, capture_generation);
    }
}

/// Give the keyboard back to the application in front, if the overlay holds it.
pub fn release_keyboard(app: &AppHandle) {
    let Some(window) = app.get_webview_window(OVERLAY_WINDOW) else {
        return;
    };
    #[cfg(target_os = "macos")]
    {
        if let Err(error) = app.run_on_main_thread(move || macos::release(&window)) {
            log::warn!("Could not give the keyboard back from the overlay: {error}");
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = window;
    }
}

/// The user left the transcript field of `capture_generation`: give the keyboard back, only
/// if that capture is still the recording in progress when the main thread runs the release.
/// A late request of a retired capture never releases the keyboard taken by a newer one; the
/// stop, the cancellation and the hide still release unconditionally ([`release_keyboard`]).
pub fn release_keyboard_for(app: &AppHandle, capture_generation: u64) {
    let Some(window) = app.get_webview_window(OVERLAY_WINDOW) else {
        return;
    };
    #[cfg(target_os = "macos")]
    {
        let Some(still_current) = capture_check(app, capture_generation) else {
            return;
        };
        let queued = app.run_on_main_thread(move || {
            if still_current() {
                macos::release(&window);
            }
        });
        if let Err(error) = queued {
            log::warn!("Could not give the keyboard back from the overlay: {error}");
        }
    }
    #[cfg(not(target_os = "macos"))]
    {
        let _ = (window, capture_generation);
    }
}

/// Whether `capture_generation` is still the recording in progress, to evaluate on the main
/// thread; `None` when the recording manager is not managed.
#[cfg(target_os = "macos")]
fn capture_check(
    app: &AppHandle,
    capture_generation: u64,
) -> Option<impl Fn() -> bool + Send + 'static> {
    let recording = app
        .try_state::<std::sync::Arc<crate::managers::audio::AudioRecordingManager>>()
        .map(|state| std::sync::Arc::clone(&state))?;
    Some(move || recording.is_recording_readiness_current(capture_generation))
}

/// Order the overlay in front without giving it the keyboard; must run on the main thread.
pub(super) fn show_without_keyboard(window: &WebviewWindow) {
    #[cfg(target_os = "macos")]
    macos::order_front(window);
    #[cfg(not(target_os = "macos"))]
    let _ = window.show();
}

/// Let the panel become key only on request; must run on the main thread after its creation.
#[cfg(target_os = "macos")]
pub(super) fn allow_keyboard_on_request(window: &WebviewWindow) {
    macos::allow_on_request(window);
}

#[cfg(target_os = "macos")]
mod macos {
    use objc2::msg_send;
    use objc2::runtime::AnyObject;
    use tauri::WebviewWindow;

    /// The live `NSWindow` of `window`, or `None` when it has none.
    fn ns_window(window: &WebviewWindow) -> Option<*mut AnyObject> {
        let pointer = window.ns_window().ok()?.cast::<AnyObject>();
        (!pointer.is_null()).then_some(pointer)
    }

    /// `orderFrontRegardless`: Tauri's `show` is `makeKeyAndOrderFront`, which would give the
    /// keyboard to a panel that can become key.
    pub(super) fn order_front(window: &WebviewWindow) {
        let Some(pointer) = ns_window(window) else {
            let _ = window.show();
            return;
        };
        // SAFETY: a live NSWindow of this process, messaged on the main thread.
        unsafe {
            let _: () = msg_send![&*pointer, orderFrontRegardless];
        }
    }

    /// A click elsewhere in the overlay (buttons, badge) does not make the panel key.
    pub(super) fn allow_on_request(window: &WebviewWindow) {
        let Some(pointer) = ns_window(window) else {
            return;
        };
        // SAFETY: the overlay window is an NSPanel (tauri-nspanel), messaged on the main thread.
        unsafe {
            let _: () = msg_send![&*pointer, setBecomesKeyOnlyIfNeeded: true];
        }
    }

    /// `still_current` is evaluated on the main thread, immediately before the panel becomes key.
    pub(super) fn take(window: &WebviewWindow, still_current: impl Fn() -> bool + Send + 'static) {
        let result = window.with_webview(move |webview| {
            let ns_window = webview.ns_window().cast::<AnyObject>();
            let web_view = webview.inner().cast::<AnyObject>();
            if ns_window.is_null() || web_view.is_null() {
                return;
            }
            // SAFETY: `with_webview` runs on the main thread with the live window and web view.
            unsafe {
                let visible: bool = msg_send![&*ns_window, isVisible];
                if !visible || !still_current() {
                    return;
                }
                let _: () = msg_send![&*ns_window, makeKeyWindow];
                let _: bool = msg_send![&*ns_window, makeFirstResponder: web_view];
            }
        });
        if let Err(error) = result {
            log::warn!("Could not give the keyboard to the overlay: {error}");
        }
    }

    /// Ordering the key panel out hands the keyboard back to the active application (Handy
    /// never became active); ordering it in again keeps the overlay visible.
    pub(super) fn release(window: &WebviewWindow) {
        let Some(pointer) = ns_window(window) else {
            return;
        };
        // SAFETY: a live NSWindow of this process, messaged on the main thread.
        unsafe {
            let key: bool = msg_send![&*pointer, isKeyWindow];
            if !key {
                return;
            }
            let visible: bool = msg_send![&*pointer, isVisible];
            let _: () = msg_send![&*pointer, orderOut: std::ptr::null_mut::<AnyObject>()];
            if visible {
                let _: () = msg_send![&*pointer, orderFrontRegardless];
            }
        }
        log::debug!("Overlay keyboard given back to the application in front");
    }
}
