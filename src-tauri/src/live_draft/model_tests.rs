//! Runs the cases shared with the overlay's TypeScript model.
use super::{compose, new_tail, snapshot_text, LiveDraft};
use serde::Deserialize;

#[derive(Deserialize)]
struct TailCase {
    name: String,
    anchor: String,
    snapshot: String,
    tail: String,
}

#[derive(Deserialize)]
struct ComposeCase {
    name: String,
    text: String,
    anchor: String,
    snapshot: String,
    expected: String,
}

#[derive(Deserialize)]
struct SnapshotCase {
    committed: String,
    tentative: String,
    text: String,
}

#[derive(Deserialize)]
struct Cases {
    tail: Vec<TailCase>,
    compose: Vec<ComposeCase>,
    snapshot: Vec<SnapshotCase>,
}

fn cases() -> Result<Cases, serde_json::Error> {
    serde_json::from_str(include_str!("../../../src/overlay/live-draft-cases.json"))
}

#[test]
fn new_tail_matches_the_shared_cases() -> Result<(), serde_json::Error> {
    for case in cases()?.tail {
        assert_eq!(
            new_tail(&case.anchor, &case.snapshot),
            case.tail,
            "{}",
            case.name
        );
    }
    Ok(())
}

#[test]
fn compose_matches_the_shared_cases() -> Result<(), serde_json::Error> {
    for case in cases()?.compose {
        let draft = LiveDraft {
            anchor: case.anchor,
            text: case.text,
        };
        assert_eq!(
            compose(&draft, &case.snapshot),
            case.expected,
            "{}",
            case.name
        );
    }
    Ok(())
}

#[test]
fn snapshot_text_matches_the_shared_cases() -> Result<(), serde_json::Error> {
    for case in cases()?.snapshot {
        assert_eq!(snapshot_text(&case.committed, &case.tentative), case.text);
    }
    Ok(())
}

#[test]
fn a_long_unmatched_suffix_is_bounded() {
    let anchor = (0..300)
        .map(|i| format!("a{i}"))
        .collect::<Vec<_>>()
        .join(" ");
    let snapshot = (0..400)
        .map(|i| format!("b{i}"))
        .collect::<Vec<_>>()
        .join(" ");
    // 300 × 400 cells exceed the cap: the first 300 tokens count as covered.
    assert!(new_tail(&anchor, &snapshot).starts_with("b300 "));
}
