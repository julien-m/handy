use super::{LiveDraft, LiveDraftStore};

fn draft(text: &str) -> Option<LiveDraft> {
    Some(LiveDraft {
        anchor: text.to_lowercase(),
        text: text.to_owned(),
    })
}

#[test]
fn the_latest_revision_of_the_active_capture_is_sealed_at_the_stop() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 1, draft("Hello"), |_| true));
    assert!(store.record(7, 2, draft("Hello there"), |_| true));
    assert_eq!(store.take_for(7), draft("Hello there"));
    // Sealed: a second read finds nothing.
    assert_eq!(store.take_for(7), None);
}

#[test]
fn an_older_revision_never_overwrites_a_newer_one() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 3, draft("Newer"), |_| true));
    assert!(!store.record(7, 2, draft("Older"), |_| true));
    assert!(!store.record(7, 3, draft("Same"), |_| true));
    assert_eq!(store.take_for(7), draft("Newer"));
}

// @spec AC-006: Accepted reset, immediate stop, delayed old edit — .specs/features/026-edit-live-transcript/spec.md#ac-006
#[test]
fn an_accepted_reset_then_an_immediate_stop_seals_no_discarded_edit() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 3, draft("Discarded speech"), |_| true));
    // The coordinator's reset effect (revision 4 at the click) runs before the queued stop.
    store.reset(7, 4);
    // Edit 4 was sent before the click and arrives late, still before the stop invalidates
    // the capture: it belongs to the discarded speech and is refused.
    assert!(!store.record(7, 4, draft("Discarded speech too"), |_| true));
    assert_eq!(store.take_for(7), None);
}

#[test]
fn an_edit_after_the_reset_click_survives_a_late_reset_effect() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 2, draft("Old"), |_| true));
    // Typed after the click (revision 4) but received before the reset effect (revision 3).
    assert!(store.record(7, 4, draft("Fresh"), |_| true));
    store.reset(7, 3);
    assert_eq!(store.take_for(7), draft("Fresh"));
}

#[test]
fn a_reset_of_a_new_capture_replaces_the_previous_slot() {
    let store = LiveDraftStore::default();
    assert!(store.record(6, 9, draft("Earlier dictation"), |_| true));
    store.reset(7, 1);
    assert!(!store.record(7, 1, draft("Discarded"), |_| true));
    assert_eq!(store.take_for(6), None);
    assert_eq!(store.take_for(7), None);
}

#[test]
fn updates_after_the_stop_or_for_another_capture_are_refused() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 1, draft("Kept"), |_| true));
    // The stop invalidated capture 7: its late keystroke is refused.
    assert!(!store.record(7, 2, draft("Late"), |generation| generation == 8));
    assert_eq!(store.take_for(8), None);
    assert_eq!(store.take_for(7), draft("Kept"));
}

#[test]
fn a_new_capture_replaces_the_previous_one_and_clear_forgets_it() {
    let store = LiveDraftStore::default();
    assert!(store.record(7, 9, draft("First"), |_| true));
    assert!(store.record(8, 1, draft("Second"), |_| true));
    assert_eq!(store.take_for(7), None);
    store.clear();
    assert_eq!(store.take_for(8), None);
}
