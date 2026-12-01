import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createCaptureExitHandler } =
  await import("../../../../../src/conductor/commands/logged/capture/exit-handler.mjs");

test("formats exit details and logs captured output", async () => {
  const onExit = createCaptureExitHandler(
    { logPath: "/virtual/logs/output.log", logName: "capture", quiet: true },
    {},
  );
  await expect(
    onExit({ code: 1, stdout: "stdout failure", stderr: "stderr failure" }),
  ).resolves.toBe(": stdout failure\nstderr failure");
  await expect(fs.readFile("/virtual/logs/output.log", "utf8")).resolves.toContain("failure");
});

test("formats exit details without a log path", async () => {
  const onExit = createCaptureExitHandler({}, {});
  await expect(onExit({ code: 0, stdout: "", stderr: "" })).resolves.toBe("");
});
