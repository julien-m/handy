//! Edited live transcript of the dictation in progress (feature 026).
//!
//! The overlay owns the field and sends each edit as a whole draft. This store keeps the
//! latest one for the active capture only: an update is accepted while its capture generation
//! is current (the stop invalidates it first) and when its revision is newer than the stored
//! one, so a late update from before a reset, from another dictation or from after the stop
//! is ignored. A live reset clears it from the coordinator's reset effect
//! ([`LiveDraftStore::reset`]), serialized before any stop; the stop seals the draft with
//! [`LiveDraftStore::take_for`]. The draft is never logged.
mod model;

pub use model::{compose, compose_in_script, compose_with, snapshot_text, LiveDraft};

use std::sync::{Mutex, MutexGuard, PoisonError};

#[derive(Default)]
struct Slot {
    capture_generation: u64,
    revision: u64,
    draft: Option<LiveDraft>,
}

/// Latest draft of the active capture, shared by the overlay commands and the stop.
#[derive(Default)]
pub struct LiveDraftStore {
    slot: Mutex<Slot>,
}

impl LiveDraftStore {
    fn lock(&self) -> MutexGuard<'_, Slot> {
        // The slot is replaced whole, so a poisoned guard still holds a consistent value.
        self.slot.lock().unwrap_or_else(PoisonError::into_inner)
    }

    // @spec FR-003: Fenced draft updates — .specs/features/026-edit-live-transcript/spec.md#fr-003
    /// Store `draft` (`None`: the user's edit was undone) for `capture_generation`. Returns whether
    /// it was accepted. `is_current` is evaluated under the store lock, so an update either
    /// lands before the stop seals the draft or is refused.
    pub fn record(
        &self,
        capture_generation: u64,
        revision: u64,
        draft: Option<LiveDraft>,
        is_current: impl FnOnce(u64) -> bool,
    ) -> bool {
        let mut slot = self.lock();
        if !is_current(capture_generation) {
            return false;
        }
        if slot.capture_generation == capture_generation && revision <= slot.revision {
            return false;
        }
        *slot = Slot {
            capture_generation,
            revision,
            draft,
        };
        true
    }

    /// Forget the edit of the speech a live reset discarded, fencing every update of
    /// `capture_generation` up to `revision` (the overlay's revision at the reset click). An
    /// edit made after the click carries a newer revision and is kept, whatever the order in
    /// which it and the reset arrive. Called by the coordinator's reset effect, before any stop.
    pub fn reset(&self, capture_generation: u64, revision: u64) {
        let mut slot = self.lock();
        if slot.capture_generation == capture_generation && slot.revision > revision {
            return;
        }
        *slot = Slot {
            capture_generation,
            revision,
            draft: None,
        };
    }

    /// Seal and take the draft of `capture_generation`; `None` when it was never edited.
    pub fn take_for(&self, capture_generation: u64) -> Option<LiveDraft> {
        let mut slot = self.lock();
        if slot.capture_generation != capture_generation {
            return None;
        }
        slot.draft.take()
    }

    /// Forget any draft (a new dictation starts).
    pub fn clear(&self) {
        *self.lock() = Slot::default();
    }
}

#[cfg(test)]
#[path = "store_tests.rs"]
mod tests;
