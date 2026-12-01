import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";
const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createRedactedOutputHandlers } =
  await import("../../../../src/conductor/commands/logged/redacted-output.mjs");

test("redacts command errors and output before logging and streaming", async () => {
  const secret = "private-token";
  const stdout = { write: jest.fn() };
  const stderr = { write: jest.fn() };
  const handlers = createRedactedOutputHandlers({
    logPath: "/virtual/logs/redacted.log",
    logName: "run",
    env: { API_TOKEN: secret },
    stdout,
    stderr,
  });
  await handlers.onError(new Error(secret));
  const errorLog = await fs.readFile("/virtual/logs/redacted.log", "utf8");
  await handlers.onExit({ stdout: secret, stderr: "warning" });
  const log = await fs.readFile("/virtual/logs/redacted.log", "utf8");
  expect(log).not.toContain(secret);
  expect(stdout.write).toHaveBeenCalledWith(expect.stringContaining("[REDACTED]"));
  expect(stderr.write).toHaveBeenCalledWith("warning");
  expect(errorLog).toContain("command could not start");
  expect(errorLog).not.toContain(secret);
});

test("uses the current environment by default", async () => {
  const handlers = createRedactedOutputHandlers({ logPath: "/virtual/logs/default.log" });
  expect(handlers.onStdout()).toBeUndefined();
  expect(handlers.onStderr()).toBeUndefined();
});
