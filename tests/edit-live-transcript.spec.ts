import { expect, test, type Page } from "@playwright/test";

type Call = { command: string; args: Record<string, unknown> | undefined };
type TestWindow = Window & {
  handyOverlayTest: {
    emit: (event: string, payload: unknown) => void;
    listeners: Map<string, number>;
    calls: Call[];
  };
};

/** The production overlay behind Tauri's event and command boundary (macOS). */
async function openOverlay(page: Page) {
  await page.addInitScript(() => {
    const callbacks: Array<(payload: unknown) => void> = [];
    const listeners = new Map<string, number>();
    const calls: Array<{ command: string; args: unknown }> = [];
    const emit = (event: string, payload: unknown) => {
      const listener = listeners.get(event);
      if (listener !== undefined) callbacks[listener]?.({ event, payload });
    };
    Object.assign(window, {
      handyOverlayTest: { emit, listeners, calls },
      __TAURI_INTERNALS__: {
        transformCallback: (callback: (payload: unknown) => void) =>
          callbacks.push(callback) - 1,
        invoke: async (
          command: string,
          args?: { event: string; handler: number },
        ) => {
          if (command === "plugin:event|listen" && args) {
            listeners.set(args.event, args.handler);
            return args.handler;
          }
          if (command === "get_app_settings") return { app_language: "en" };
          if (
            command === "update_live_draft" ||
            command === "set_overlay_keyboard" ||
            command === "reset_live_dictation"
          ) {
            calls.push({ command, args });
          }
          // The reset's clearing snapshot is emitted by the test, at the audio cut.
          return null;
        },
        metadata: {
          currentWindow: { label: "recording_overlay" },
          currentWebview: {
            windowLabel: "recording_overlay",
            label: "recording_overlay",
          },
        },
      },
      __TAURI_EVENT_PLUGIN_INTERNALS__: { unregisterListener: () => undefined },
      __TAURI_OS_PLUGIN_INTERNALS__: { platform: "macos" },
    });
  });
  await page.goto("/src/overlay/index.html");
  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as TestWindow).handyOverlayTest.listeners.has(
          "stream-phase-event",
        ),
      ),
    )
    .toBe(true);
}

const emit = (page: Page, event: string, payload: unknown) =>
  page.evaluate(
    ([event, payload]) =>
      (window as TestWindow).handyOverlayTest.emit(event, payload),
    [event, payload] as const,
  );

const calls = (page: Page, command: string) =>
  page.evaluate(
    (command) =>
      (window as TestWindow).handyOverlayTest.calls.filter(
        (call) => call.command === command,
      ),
    command,
  );

const select = (page: Page, start: number, end: number) =>
  page
    .getByRole("textbox", { name: "Live transcript" })
    .evaluate(
      (field: HTMLTextAreaElement, [start, end]) =>
        field.setSelectionRange(start, end),
      [start, end] as const,
    );

const selection = (page: Page) =>
  page
    .getByRole("textbox", { name: "Live transcript" })
    .evaluate((field: HTMLTextAreaElement) => [
      field.selectionStart,
      field.selectionEnd,
    ]);

test("edits stay while dictated words append at the end", async ({ page }) => {
  const captureGeneration = Date.now();
  await openOverlay(page);
  await emit(page, "show-overlay", "streaming");
  await emit(page, "recording-ready", captureGeneration);
  const transcript = page.getByRole("textbox", { name: "Live transcript" });

  await emit(page, "stream-text-event", {
    committed: "send the report",
    tentative: "to Mark",
  });
  await expect(transcript).toHaveValue("send the report to Mark");
  // Never focused by itself: the keyboard stays with the application in front.
  await expect(transcript).not.toBeFocused();
  expect(await calls(page, "set_overlay_keyboard")).toEqual([]);

  await transcript.click();
  await expect
    .poll(() => calls(page, "set_overlay_keyboard"))
    .toEqual([
      {
        command: "set_overlay_keyboard",
        args: { captureGeneration, wanted: true },
      },
    ]);

  // Replace the selected word by typing.
  const name = "Mark";
  const nameStart = (await transcript.inputValue()).lastIndexOf(name);
  await select(page, nameStart, nameStart + name.length);
  await page.keyboard.type("Marc");
  await expect(transcript).toHaveValue("send the report to Marc");
  const updates = await calls(page, "update_live_draft");
  expect(updates.at(-1)?.args).toEqual({
    captureGeneration,
    revision: updates.length,
    draft: {
      anchor: "send the report to Mark",
      text: "send the report to Marc",
    },
  });

  // New speech appends at the end; the caret of the user does not move.
  const firstWordEnd = (await transcript.inputValue()).indexOf(" ");
  await select(page, firstWordEnd, firstWordEnd);
  await emit(page, "stream-text-event", {
    committed: "send the report to Mark",
    tentative: "tomorrow",
  });
  await expect(transcript).toHaveValue("send the report to Marc tomorrow");
  expect(await selection(page)).toEqual([firstWordEnd, firstWordEnd]);

  // Typing at the caret while the engine revises its tentative word.
  await page.keyboard.type("ing");
  await expect(transcript).toHaveValue("sending the report to Marc tomorrow");
  const selectedWord = "the";
  const selectedStart = (await transcript.inputValue()).indexOf(selectedWord);
  const selectedEnd = selectedStart + selectedWord.length;
  await select(page, selectedStart, selectedEnd);
  await emit(page, "stream-text-event", {
    committed: "send the report to Mark",
    tentative: "tomorow morning",
  });
  await expect(transcript).toHaveValue(
    "sending the report to Marc tomorrow morning",
  );
  expect(await selection(page)).toEqual([selectedStart, selectedEnd]);
  const revisions = (await calls(page, "update_live_draft")).map(
    (call) => call.args?.revision as number,
  );
  expect(revisions).toEqual([...revisions].sort((a, b) => a - b));
});

// @spec AC-006: One serialized reset fences the edit; stale previews wait for the cut — .specs/features/026-edit-live-transcript/spec.md#ac-006
test("reset discards the edited transcript", async ({ page }) => {
  const captureGeneration = Date.now();
  await openOverlay(page);
  await emit(page, "show-overlay", "streaming");
  await emit(page, "recording-ready", captureGeneration);
  const transcript = page.getByRole("textbox", { name: "Live transcript" });
  await emit(page, "stream-text-event", {
    committed: "",
    tentative: "the first try",
  });
  await transcript.click();
  const word = "first";
  const wordStart = (await transcript.inputValue()).indexOf(word);
  await select(page, wordStart, wordStart + word.length);
  await page.keyboard.type("second");
  await expect(transcript).toHaveValue("the second try");
  const before = (await calls(page, "update_live_draft")).length;

  await page.getByRole("button", { name: "Reset dictation" }).click();
  await expect(transcript).toHaveValue("");
  // One command carries the fence: no separate draft tombstone can race the stop.
  expect(await calls(page, "update_live_draft")).toHaveLength(before);
  expect(await calls(page, "reset_live_dictation")).toEqual([
    {
      command: "reset_live_dictation",
      args: { captureGeneration, draftRevision: before },
    },
  ]);

  // A preview of the discarded speech, emitted before the audio cut, is not shown.
  await emit(page, "stream-text-event", {
    committed: "",
    tentative: "the first try again",
  });
  await expect(transcript).toHaveValue("");
  // The cut's clearing snapshot acknowledges the reset; fresh speech shows again.
  await emit(page, "stream-text-event", { committed: "", tentative: "" });
  await emit(page, "stream-text-event", {
    committed: "a new phrase",
    tentative: "",
  });
  await expect(transcript).toHaveValue("a new phrase");

  // Finalizing: the transcript stays visible and read-only.
  await emit(page, "stream-phase-event", {
    phase: "working",
    kind: "transcribing",
  });
  await expect(transcript).toHaveAttribute("readonly", "");
});

/** The viewport x where `prefix` ends on the field's first line, from its computed font. */
const textX = (page: Page, prefix: string) =>
  page
    .getByRole("textbox", { name: "Live transcript" })
    .evaluate((field: HTMLTextAreaElement, prefix) => {
      const style = getComputedStyle(field);
      const context = document.createElement("canvas").getContext("2d");
      if (!context) throw new Error("No 2D canvas to measure the transcript");
      context.font = style.font;
      return (
        field.getBoundingClientRect().left +
        parseFloat(style.paddingLeft) +
        context.measureText(prefix).width
      );
    }, prefix);

// @spec AC-003: Snapshots never move the caret or selection, untouched field included — .specs/features/026-edit-live-transcript/spec.md#ac-003
test("a first click and a drag in the untouched transcript survive new previews", async ({
  page,
}) => {
  const captureGeneration = Date.now();
  await openOverlay(page);
  await emit(page, "show-overlay", "streaming");
  await emit(page, "recording-ready", captureGeneration);
  const transcript = page.getByRole("textbox", { name: "Live transcript" });
  const firstPreview = "send the report";
  await emit(page, "stream-text-event", {
    committed: "",
    tentative: firstPreview,
  });
  await expect(transcript).toHaveValue(firstPreview);
  // Wait until the overlay has settled (entrance animation) before reading positions.
  await transcript.click({ trial: true });
  const box = await transcript.boundingBox();
  if (!box) throw new Error("The live transcript has no layout box");
  const lineY = box.y + box.height / 2;

  // A native click inside the words, before any edit, places the caret there.
  const clickedPrefix = "send th";
  await page.mouse.click(await textX(page, clickedPrefix), lineY);
  await expect(transcript).toBeFocused();
  const [caret, caretEnd] = await selection(page);
  expect(caretEnd).toBe(caret);
  expect(caret).toBeGreaterThan(0);
  expect(caret).toBeLessThan(firstPreview.length);

  // Speech keeps arriving while the transcript is still untouched.
  await emit(page, "stream-text-event", {
    committed: firstPreview,
    tentative: "to Mark",
  });
  await expect(transcript).toHaveValue("send the report to Mark");
  expect(await selection(page)).toEqual([caret, caret]);

  // A drag over part of the words, still untouched, is kept as previews arrive.
  await page.mouse.move(await textX(page, "send "), lineY);
  await page.mouse.down();
  await page.mouse.move(await textX(page, "send the rep"), lineY);
  await page.mouse.up();
  const dragged = await selection(page);
  expect(dragged[0]).toBeGreaterThan(0);
  expect(dragged[1]).toBeGreaterThan(dragged[0]);
  expect(dragged[1]).toBeLessThan(firstPreview.length);
  await emit(page, "stream-text-event", {
    committed: "send the report to Mark",
    tentative: "tomorrow",
  });
  await expect(transcript).toHaveValue("send the report to Mark tomorrow");
  expect(await selection(page)).toEqual(dragged);
  // Placing the caret and selecting are not edits.
  expect(await calls(page, "update_live_draft")).toEqual([]);
});
