//! Runs the cases shared with the overlay's TypeScript model.
use super::{compose, new_tail, new_tail_in_script, snapshot_text, LiveDraft};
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

fn words(prefix: &str, count: usize) -> String {
    (0..count)
        .map(|i| format!("{prefix}{i}"))
        .collect::<Vec<_>>()
        .join(" ")
}

#[test]
fn the_closer_script_anchor_wins_and_the_displayed_one_on_a_tie() {
    // Exact displayed match: kept even though the converted anchor differs.
    assert_eq!(new_tail_in_script("萬里", "萬裡", "萬里長城"), "長城");
    // Only the converted anchor matches the converted final text.
    assert_eq!(new_tail_in_script("國際", "国际", "国际会议"), "会议");
    // Equal costs (one token each) keep the displayed anchor and its shorter coverage.
    assert_eq!(new_tail_in_script("a q", "a b q", "a b c"), "b c");
    assert_eq!(new_tail_in_script("a b q", "a q", "a b c"), "c");
}

#[test]
fn a_bounded_alignment_takes_the_converted_anchor_only_on_an_exact_match() {
    let displayed = words("a", 250);
    let snapshot = format!("{} {}", words("b", 300), words("c", 100));
    // Neither cost is computed: the converted anchor wins only because it matches exactly.
    assert!(new_tail_in_script(&displayed, &words("b", 300), &snapshot).starts_with("c0 "));
    // A near match of the converted anchor keeps the displayed one (its 250 tokens covered).
    let near = format!("x {}", words("b", 299));
    assert!(new_tail_in_script(&displayed, &near, &snapshot).starts_with("b250 "));
}
