import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createRedactedOutputCallbacks } =
  await import("../../../../../src/conductor/commands/logged/redacted-output/callbacks.mjs");

test("redacts logged command errors and output before streaming", async () => {
  const secret = "private-token";
  const stdout = { write: jest.fn() };
  const stderr = { write: jest.fn() };
  const callbacks = createRedactedOutputCallbacks(
    { logPath: "/virtual/redacted.log", logName: "run", env: { API_TOKEN: secret } },
    { onStdout: (chunk) => stdout.write(chunk), onStderr: (chunk) => stderr.write(chunk) },
  );
  await callbacks.onError(new Error(secret));
  const errorLog = await fs.readFile("/virtual/redacted.log", "utf8");
  await callbacks.onExit({ stdout: secret, stderr: "warning" });
  const log = await fs.readFile("/virtual/redacted.log", "utf8");
  expect(log).not.toContain(secret);
  expect(errorLog).toContain("command could not start");
  expect(errorLog).not.toContain(secret);
  expect(stdout.write).toHaveBeenCalledWith("[REDACTED]");
  expect(stderr.write).toHaveBeenCalledWith("warning");
});
