import { expect, test } from "@playwright/test";

/** Exercise the production overlay using Tauri's event and command boundary. */
test("reset clears live text and leaves the overlay listening", async ({
  page,
}) => {
  const discarded = "The first sentence";
  const retained = "The second sentence";
  const captureGeneration = Date.now();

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
          if (command === "reset_live_dictation") {
            calls.push({ command, args });
            emit("stream-text-event", { committed: "", tentative: "" });
          }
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
      __TAURI_EVENT_PLUGIN_INTERNALS__: {
        unregisterListener: () => undefined,
      },
      __TAURI_OS_PLUGIN_INTERNALS__: {
        platform: "macos",
      },
    });
  });
  await page.goto("/src/overlay/index.html");

  type TestWindow = Window & {
    handyOverlayTest: {
      emit: (event: string, payload: unknown) => void;
      listeners: Map<string, number>;
      calls: Array<{ command: string; args: unknown }>;
    };
  };
  const emit = (event: string, payload: unknown) =>
    page.evaluate(
      ([event, payload]) =>
        (window as TestWindow).handyOverlayTest.emit(event, payload),
      [event, payload] as const,
    );

  await expect
    .poll(() =>
      page.evaluate(() =>
        (window as TestWindow).handyOverlayTest.listeners.has(
          "stream-phase-event",
        ),
      ),
    )
    .toBe(true);
  await emit("show-overlay", "streaming");
  const reset = page.getByRole("button", { name: "Reset dictation" });
  const cancel = page.getByRole("button", { name: "cancel", exact: true });
  await expect(cancel).toBeVisible();
  await expect(reset).toHaveCount(0);
  await emit("recording-ready", captureGeneration);
  await expect(reset).toBeVisible();
  const transcript = page.getByRole("textbox", { name: "Live transcript" });
  await emit("stream-text-event", { committed: "", tentative: discarded });
  await expect(transcript).toHaveValue(discarded);

  await reset.click();
  await expect(transcript).toHaveValue("");
  await expect(page.locator(".scard.open")).toBeVisible();
  await expect(reset).toBeVisible();
  await expect(cancel).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(() => (window as TestWindow).handyOverlayTest.calls),
    )
    .toEqual([
      {
        command: "reset_live_dictation",
        args: { captureGeneration, draftRevision: 0 },
      },
    ]);

  await emit("stream-text-event", { committed: retained, tentative: "" });
  await expect(transcript).toHaveValue(retained);
  await emit("stream-phase-event", { phase: "working", kind: "transcribing" });
  await expect(reset).toHaveCount(0);
  await expect(cancel).toBeVisible();

  await emit("show-overlay", "recording");
  await expect(page.locator(".scard.compact")).toBeVisible();
  await expect(reset).toHaveCount(0);
});
