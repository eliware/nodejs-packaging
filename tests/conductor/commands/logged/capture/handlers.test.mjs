import { expect, test } from "@jest/globals";
const { default: createCaptureHandlers } =
  await import("../../../../../src/conductor/commands/logged/capture/handlers.mjs");

test("composes exit and spawn error handlers", () => {
  const handlers = createCaptureHandlers({
    logPath: "/virtual/logs/output.log",
    logName: "capture",
    quiet: true,
  });
  expect(typeof handlers.onError).toBe("function");
  expect(typeof handlers.onExit).toBe("function");
  expect(typeof createCaptureHandlers().onExit).toBe("function");
});
