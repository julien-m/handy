import { describe, expect, test } from "bun:test";
import cases from "./live-draft-cases.json";
import {
  composeDraft,
  displayText,
  newTail,
  snapshotText,
} from "./live-draft-model";

// The Rust model (`src-tauri/src/live_draft/model.rs`) runs the same cases.
describe("live draft reconciliation", () => {
  for (const item of cases.tail) {
    test(`tail: ${item.name}`, () => {
      expect(newTail(item.anchor, item.snapshot)).toBe(item.tail);
    });
  }

  for (const item of cases.compose) {
    test(`compose: ${item.name}`, () => {
      const draft = { anchor: item.anchor, text: item.text };
      expect(composeDraft(draft, item.snapshot)).toBe(item.expected);
    });
  }

  for (const item of cases.snapshot) {
    test(`snapshot: "${item.committed}" + "${item.tentative}"`, () => {
      expect(snapshotText(item.committed, item.tentative)).toBe(item.text);
    });
  }

  test("an untouched dictation shows the snapshot itself", () => {
    expect(displayText(null, "hello world")).toBe("hello world");
  });

  test("speech keeps appending after several snapshots", () => {
    const draft = { anchor: "we meet at", text: "We meet at" };
    const snapshots = [
      "we meet at nine",
      "we meet at nine in the",
      "we meet at nine in the lobby",
    ];
    expect(snapshots.map((snapshot) => displayText(draft, snapshot))).toEqual([
      "We meet at nine",
      "We meet at nine in the",
      "We meet at nine in the lobby",
    ]);
  });
});
