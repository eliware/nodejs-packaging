import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../../test-fixtures/memory-fs.mjs";
const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createCaptureHandlers } =
  await import("../../../../../src/conductor/commands/logged/capture/handlers.mjs");

test("composes exit and spawn error handlers", async () => {
  const handlers = createCaptureHandlers({
    logPath: "/virtual/logs/output.log",
    logName: "capture",
    quiet: true,
  });
  await handlers.onError(new Error("capture spawn failure"));
  expect(typeof handlers.onExit).toBe("function");
  expect(typeof createCaptureHandlers().onExit).toBe("function");
});
