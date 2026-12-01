import { expect, test } from "@jest/globals";
const { default: createRedactedOutputHandlers } =
  await import("../../../../src/conductor/commands/logged/redacted-output.mjs");

test("composes stream and redacted output callbacks", () => {
  const handlers = createRedactedOutputHandlers({ logPath: "/virtual/logs/default.log" });
  expect(handlers.onStdout).toBeInstanceOf(Function);
  expect(handlers.onStderr).toBeInstanceOf(Function);
  expect(handlers.onError).toBeInstanceOf(Function);
  expect(handlers.onExit).toBeInstanceOf(Function);
});
