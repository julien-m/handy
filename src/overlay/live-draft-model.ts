// @spec FR-001: Shared live draft reconciliation — .specs/features/026-edit-live-transcript/spec.md#fr-001
// Mirror of `src-tauri/src/live_draft/model.rs`. Both are checked against
// `live-draft-cases.json`; change them together.
import type { LiveDraft } from "@/bindings";

/** Code point ranges of scripts written without spaces: one token per character. */
const UNSPACED_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x0e00, 0x0eff], // Thai, Lao
  [0x1000, 0x109f], // Myanmar
  [0x1780, 0x17ff], // Khmer
  [0x3040, 0x30ff], // Hiragana, Katakana
  [0x31f0, 0x31ff], // Katakana extension
  [0x3400, 0x4dbf], // CJK extension A
  [0x4e00, 0x9fff], // CJK unified ideographs
  [0xf900, 0xfaff], // CJK compatibility ideographs
  [0xff66, 0xff9f], // Halfwidth Katakana
  [0x20000, 0x2fa1f], // CJK extensions B and later
];

/** Above this many alignment cells, unmatched snapshot tokens past the anchor's length are new. */
const MAX_ALIGNMENT_CELLS = 40_000;

const LETTER_OR_DIGIT = /[\p{Alphabetic}\p{N}]/u;

interface Token {
  /** UTF-16 offset of the token in its text. */
  start: number;
  /** Comparison key: lowercase letters and digits, or the token itself without any. */
  key: string;
}

function isUnspaced(char: string): boolean {
  const point = char.codePointAt(0) ?? 0;
  return UNSPACED_RANGES.some(([low, high]) => point >= low && point <= high);
}

/** Unicode White_Space, as Rust's `char::is_whitespace`. */
function isSpace(char: string): boolean {
  return (/\s/u.test(char) && char !== "﻿") || char === "\u0085";
}

function tokenKey(token: string): string {
  const letters = Array.from(token)
    .filter((char) => LETTER_OR_DIGIT.test(char))
    .join("");
  return letters ? letters.toLowerCase() : token;
}

function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let runStart = -1;
  let offset = 0;
  const closeRun = (end: number) => {
    if (runStart < 0) return;
    tokens.push({ start: runStart, key: tokenKey(text.slice(runStart, end)) });
    runStart = -1;
  };
  for (const char of text) {
    if (isSpace(char)) {
      closeRun(offset);
    } else if (isUnspaced(char)) {
      closeRun(offset);
      tokens.push({ start: offset, key: tokenKey(char) });
    } else if (runStart < 0) {
      runStart = offset;
    }
    offset += char.length;
  }
  closeRun(offset);
  return tokens;
}

function characterDistance(left: string, right: string): number {
  const a = Array.from(left);
  const b = Array.from(right);
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= b.length; j += 1) {
      current[j] = Math.min(
        previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
        previous[j] + 1,
        current[j - 1] + 1,
      );
    }
    previous = current;
  }
  return previous[b.length];
}

/** Replacing a token costs 1 when both are similar, else as much as a deletion plus an insertion. */
function replacementCost(left: string, right: string): number {
  if (left === right) return 0;
  const longest = Math.max(Array.from(left).length, Array.from(right).length);
  return characterDistance(left, right) * 2 <= longest ? 1 : 2;
}

/** Number of snapshot tokens aligned with the whole anchor (the rest is new speech). */
function consumedTokens(anchor: string[], snapshot: string[]): number {
  let prefix = 0;
  while (
    prefix < anchor.length &&
    prefix < snapshot.length &&
    anchor[prefix] === snapshot[prefix]
  ) {
    prefix += 1;
  }
  const rows = anchor.length - prefix;
  const columns = snapshot.length - prefix;
  if (rows === 0) return prefix;
  if (rows * columns > MAX_ALIGNMENT_CELLS) {
    return prefix + Math.min(rows, columns);
  }
  let previous = Array.from({ length: columns + 1 }, (_, j) => j);
  for (let i = 1; i <= rows; i += 1) {
    const current = [i];
    for (let j = 1; j <= columns; j += 1) {
      current[j] = Math.min(
        previous[j - 1] +
          replacementCost(anchor[prefix + i - 1], snapshot[prefix + j - 1]),
        previous[j] + 1,
        current[j - 1] + 1,
      );
    }
    previous = current;
  }
  // Minimal cost; on a tie the longest snapshot prefix, so a revision is consumed.
  let best = 0;
  for (let j = 1; j <= columns; j += 1) {
    if (previous[j] <= previous[best]) best = j;
  }
  return prefix + best;
}

/** The words of `snapshot` dictated after the part already covered by `anchor`. */
export function newTail(anchor: string, snapshot: string): string {
  const snapshotTokens = tokenize(snapshot);
  const consumed = consumedTokens(
    tokenize(anchor).map((token) => token.key),
    snapshotTokens.map((token) => token.key),
  );
  if (consumed >= snapshotTokens.length) return "";
  return snapshot.slice(snapshotTokens[consumed].start).trim();
}

/** Append `tail` to `text`: one space between words, none for unspaced scripts. */
export function joinText(text: string, tail: string): string {
  if (!tail) return text;
  if (!text) return tail;
  const textChars = Array.from(text);
  const last = textChars[textChars.length - 1] ?? "";
  const first = Array.from(tail)[0] ?? "";
  if (isSpace(last) || isUnspaced(last) || isUnspaced(first)) {
    return text + tail;
  }
  return `${text} ${tail}`;
}

/** One live snapshot read as a single text. */
export function snapshotText(committed: string, tentative: string): string {
  return joinText(committed, tentative);
}

/** What an edited dictation shows and delivers for `snapshot`. */
export function composeDraft(draft: LiveDraft, snapshot: string): string {
  return joinText(draft.text, newTail(draft.anchor, snapshot));
}

/** The field's text: the snapshot itself until the user edits. */
export function displayText(draft: LiveDraft | null, snapshot: string): string {
  return draft ? composeDraft(draft, snapshot) : snapshot;
}
