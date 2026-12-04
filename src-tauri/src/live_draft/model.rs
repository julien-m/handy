//! Reconciliation of an edited live transcript with later engine text (feature 026).
//!
//! Mirror of `src/overlay/live-draft-model.ts`; both run `src/overlay/live-draft-cases.json`.
//! A draft freezes every word of the snapshot it was edited from (`anchor`); a later snapshot
//! or the final text only contributes the tokens after the part aligned with that anchor.
//! The script-aware choice of anchor ([`new_tail_in_script`]) serves only the native final text.
// @spec FR-001: Shared live draft reconciliation — .specs/features/026-edit-live-transcript/spec.md#fr-001
use serde::{Deserialize, Serialize};
use specta::Type;

/// Text the user edited in the live overlay, with the snapshot its words came from.
// `anchor`: the engine snapshot (committed and tentative words) shown at the last edit.
// `text`: the field after that edit, delivered verbatim.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, Type)]
pub struct LiveDraft {
    pub anchor: String,
    pub text: String,
}

/// Code point ranges of scripts written without spaces: one token per character.
const UNSPACED_RANGES: [(u32, u32); 10] = [
    (0x0e00, 0x0eff),   // Thai, Lao
    (0x1000, 0x109f),   // Myanmar
    (0x1780, 0x17ff),   // Khmer
    (0x3040, 0x30ff),   // Hiragana, Katakana
    (0x31f0, 0x31ff),   // Katakana extension
    (0x3400, 0x4dbf),   // CJK extension A
    (0x4e00, 0x9fff),   // CJK unified ideographs
    (0xf900, 0xfaff),   // CJK compatibility ideographs
    (0xff66, 0xff9f),   // Halfwidth Katakana
    (0x20000, 0x2fa1f), // CJK extensions B and later
];

/// Above this many alignment cells, unmatched snapshot tokens past the anchor's length are new.
const MAX_ALIGNMENT_CELLS: usize = 40_000;

struct Token {
    /// Byte offset of the token in its text.
    start: usize,
    /// Lowercase letters and digits, or the token itself without any.
    key: String,
}

fn is_unspaced(c: char) -> bool {
    let point = u32::from(c);
    UNSPACED_RANGES
        .iter()
        .any(|&(low, high)| (low..=high).contains(&point))
}

fn token_key(token: &str) -> String {
    let letters: String = token.chars().filter(|c| c.is_alphanumeric()).collect();
    if letters.is_empty() {
        token.to_owned()
    } else {
        letters.to_lowercase()
    }
}

fn tokenize(text: &str) -> Vec<Token> {
    let mut tokens = Vec::new();
    let mut run_start: Option<usize> = None;
    let close_run = |tokens: &mut Vec<Token>, run_start: &mut Option<usize>, end: usize| {
        if let Some(start) = run_start.take() {
            tokens.push(Token {
                start,
                key: token_key(&text[start..end]),
            });
        }
    };
    for (offset, c) in text.char_indices() {
        if c.is_whitespace() {
            close_run(&mut tokens, &mut run_start, offset);
        } else if is_unspaced(c) {
            close_run(&mut tokens, &mut run_start, offset);
            let end = offset + c.len_utf8();
            tokens.push(Token {
                start: offset,
                key: token_key(&text[offset..end]),
            });
        } else if run_start.is_none() {
            run_start = Some(offset);
        }
    }
    close_run(&mut tokens, &mut run_start, text.len());
    tokens
}

fn character_distance(left: &str, right: &str) -> usize {
    let a: Vec<char> = left.chars().collect();
    let b: Vec<char> = right.chars().collect();
    let mut previous: Vec<usize> = (0..=b.len()).collect();
    for i in 1..=a.len() {
        let mut current = vec![i; b.len() + 1];
        for j in 1..=b.len() {
            current[j] = (previous[j - 1] + usize::from(a[i - 1] != b[j - 1]))
                .min(previous[j] + 1)
                .min(current[j - 1] + 1);
        }
        previous = current;
    }
    previous[b.len()]
}

/// Replacing a token costs 1 when both are similar, else as much as a deletion plus an insertion.
fn replacement_cost(left: &str, right: &str) -> usize {
    if left == right {
        return 0;
    }
    let longest = left.chars().count().max(right.chars().count());
    if character_distance(left, right) * 2 <= longest {
        1
    } else {
        2
    }
}

/// How the whole anchor aligns with a prefix of the snapshot.
struct Alignment {
    /// Snapshot tokens aligned with the anchor (the rest is new speech).
    consumed: usize,
    /// Minimal edit cost of that alignment; `None` when the bounded heuristic skipped it.
    cost: Option<usize>,
}

fn align(anchor: &[&str], snapshot: &[&str]) -> Alignment {
    let prefix = anchor
        .iter()
        .zip(snapshot)
        .take_while(|(left, right)| left == right)
        .count();
    let rows = anchor.len() - prefix;
    let columns = snapshot.len() - prefix;
    if rows == 0 {
        return Alignment {
            consumed: prefix,
            cost: Some(0),
        };
    }
    if rows.saturating_mul(columns) > MAX_ALIGNMENT_CELLS {
        return Alignment {
            consumed: prefix + rows.min(columns),
            cost: None,
        };
    }
    let mut previous: Vec<usize> = (0..=columns).collect();
    for i in 1..=rows {
        let mut current = vec![i; columns + 1];
        for j in 1..=columns {
            current[j] = (previous[j - 1]
                + replacement_cost(anchor[prefix + i - 1], snapshot[prefix + j - 1]))
            .min(previous[j] + 1)
            .min(current[j - 1] + 1);
        }
        previous = current;
    }
    // Minimal cost; on a tie the longest snapshot prefix, so a revision is consumed.
    let mut best = 0;
    for j in 1..=columns {
        if previous[j] <= previous[best] {
            best = j;
        }
    }
    Alignment {
        consumed: prefix + best,
        cost: Some(previous[best]),
    }
}

fn token_keys(tokens: &[Token]) -> Vec<&str> {
    tokens.iter().map(|t| t.key.as_str()).collect()
}

/// The words of `snapshot` after `consumed` aligned tokens.
fn tail_after<'a>(snapshot: &'a str, snapshot_tokens: &[Token], consumed: usize) -> &'a str {
    match snapshot_tokens.get(consumed) {
        Some(token) => snapshot[token.start..].trim(),
        None => "",
    }
}

/// The words of `snapshot` dictated after the part already covered by `anchor`.
pub fn new_tail<'a>(anchor: &str, snapshot: &'a str) -> &'a str {
    let anchor_tokens = tokenize(anchor);
    let snapshot_tokens = tokenize(snapshot);
    let consumed = align(&token_keys(&anchor_tokens), &token_keys(&snapshot_tokens)).consumed;
    tail_after(snapshot, &snapshot_tokens, consumed)
}

// @spec FR-004: The anchor is aligned in the final text's script — .specs/features/026-edit-live-transcript/spec.md#fr-004
/// The words of `snapshot` after the part covered by the anchor the user saw (`displayed`) or
/// by the same anchor written in the snapshot's script (`converted`), whichever aligns at the
/// lower cost; the displayed one on a tie. Script conversion is not idempotent (萬里 becomes 萬裡
/// when converted twice), so an already converted anchor is never forced through it again, and
/// an unconverted one (a live engine's preview) still meets a converted final text. When the
/// bounded heuristic skips a cost, the converted anchor wins only with an exact match.
pub fn new_tail_in_script<'a>(displayed: &str, converted: &str, snapshot: &'a str) -> &'a str {
    let snapshot_tokens = tokenize(snapshot);
    let snapshot_keys = token_keys(&snapshot_tokens);
    let original = align(&token_keys(&tokenize(displayed)), &snapshot_keys);
    if original.cost == Some(0) || displayed == converted {
        return tail_after(snapshot, &snapshot_tokens, original.consumed);
    }
    let alternative = align(&token_keys(&tokenize(converted)), &snapshot_keys);
    let use_converted = match (original.cost, alternative.cost) {
        (Some(original_cost), Some(converted_cost)) => converted_cost < original_cost,
        (_, converted_cost) => converted_cost == Some(0),
    };
    let consumed = if use_converted {
        alternative.consumed
    } else {
        original.consumed
    };
    tail_after(snapshot, &snapshot_tokens, consumed)
}

/// Append `tail` to `text`: one space between words, none for unspaced scripts.
pub fn join_text(text: &str, tail: &str) -> String {
    let (Some(last), Some(first)) = (text.chars().next_back(), tail.chars().next()) else {
        return format!("{text}{tail}");
    };
    if last.is_whitespace() || is_unspaced(last) || is_unspaced(first) {
        format!("{text}{tail}")
    } else {
        format!("{text} {tail}")
    }
}

/// One live snapshot read as a single text.
pub fn snapshot_text(committed: &str, tentative: &str) -> String {
    join_text(committed, tentative)
}

/// What an edited dictation delivers when the engine's text is `snapshot`.
pub fn compose(draft: &LiveDraft, snapshot: &str) -> String {
    compose_with(draft, snapshot, str::to_owned)
}

// @spec FR-004: Only the new words go through the text stages — .specs/features/026-edit-live-transcript/spec.md#fr-004
/// The draft text verbatim, then the words of the engine's unprocessed `snapshot` dictated after
/// the draft's anchor, passed through `process` (the native text stages). Aligning before any
/// rewrite keeps a replaced or removed word from coming back as new speech, and the draft
/// is never rewritten.
pub fn compose_with(
    draft: &LiveDraft,
    snapshot: &str,
    process: impl FnOnce(&str) -> String,
) -> String {
    compose_tail(draft, new_tail(&draft.anchor, snapshot), process)
}

/// [`compose_with`] for a final text whose Chinese script was converted: the tail follows the
/// anchor chosen by [`new_tail_in_script`], `converted_anchor` being the draft's anchor
/// converted like the final text.
pub fn compose_in_script(
    draft: &LiveDraft,
    converted_anchor: &str,
    snapshot: &str,
    process: impl FnOnce(&str) -> String,
) -> String {
    compose_tail(
        draft,
        new_tail_in_script(&draft.anchor, converted_anchor, snapshot),
        process,
    )
}

fn compose_tail(draft: &LiveDraft, tail: &str, process: impl FnOnce(&str) -> String) -> String {
    if tail.is_empty() {
        return draft.text.clone();
    }
    join_text(&draft.text, process(tail).trim())
}

#[cfg(test)]
#[path = "model_tests.rs"]
mod tests;
