import { expect, jest, test } from "@jest/globals";
const handleCaptureError = jest.fn();
jest.unstable_mockModule(
  "../../../../../src/conductor/commands/logged/capture/error-handler.mjs",
  () => ({
    default: handleCaptureError,
  }),
);
const { default: createCaptureHandlers } =
  await import("../../../../../src/conductor/commands/logged/capture/handlers.mjs");

test("composes exit and spawn error handlers", () => {
  const handlers = createCaptureHandlers({
    logPath: "/virtual/logs/output.log",
    logName: "capture",
    quiet: true,
  });
  handlers.onError(new Error("spawn"));
  expect(handleCaptureError).toHaveBeenCalledWith(
    expect.objectContaining({ message: "spawn" }),
    expect.objectContaining({ logName: "capture" }),
    process.env,
  );
  expect(typeof handlers.onExit).toBe("function");
  expect(typeof createCaptureHandlers().onExit).toBe("function");
});
