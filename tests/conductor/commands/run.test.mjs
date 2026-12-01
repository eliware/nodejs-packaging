import { expect, jest, test } from "@jest/globals";

const runProcess = jest.fn(async () => ({ code: 0, stdout: "captured", stderr: "captured" }));
jest.unstable_mockModule("../../../src/conductor/commands/process.mjs", () => ({
  default: runProcess,
}));
const { default: runCommand } = await import("../../../src/conductor/commands/run.mjs");

test("delegates inherited command settings and returns the process code", async () => {
  runProcess.mockClear();
  await expect(
    runCommand("node", ["script.mjs"], { env: { MODE: "test" }, cwd: "/virtual" }),
  ).resolves.toEqual({ code: 0 });
  expect(runProcess).toHaveBeenCalledWith("node", ["script.mjs"], {
    cwd: "/virtual",
    env: { MODE: "test" },
    stdio: "inherit",
    onExit: expect.any(Function),
  });
  await expect(runProcess.mock.calls[0][2].onExit()).resolves.toBe("");
});

test("uses the process environment when options are omitted", async () => {
  runProcess.mockClear();
  await expect(runCommand("node", [])).resolves.toEqual({ code: 0 });
  expect(runProcess).toHaveBeenCalledWith("node", [], {
    cwd: undefined,
    env: process.env,
    stdio: "inherit",
    onExit: expect.any(Function),
  });
});
