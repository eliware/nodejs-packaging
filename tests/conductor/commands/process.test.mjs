import { expect, jest, test } from "@jest/globals";

const runProcessLifecycle = jest.fn(async () => ({ code: 0, stdout: "out", stderr: "err" }));
jest.unstable_mockModule("../../../src/conductor/commands/process/lifecycle.mjs", () => ({
  default: runProcessLifecycle,
}));
const { default: runProcess } = await import("../../../src/conductor/commands/process.mjs");

test("delegates command arguments and options to the process lifecycle", async () => {
  const options = { cwd: "/virtual", env: {}, stdio: "pipe" };
  runProcessLifecycle.mockClear();
  await expect(runProcess("node", ["script.mjs"], options)).resolves.toEqual({
    code: 0,
    stdout: "out",
    stderr: "err",
  });
  expect(runProcessLifecycle).toHaveBeenCalledWith("node", ["script.mjs"], options);
});
test("returns the lifecycle result without changing it", async () => {
  runProcessLifecycle.mockResolvedValueOnce({ code: 3, stderr: "failed" });
  await expect(runProcess("tool", [], {})).resolves.toEqual({ code: 3, stderr: "failed" });
});
