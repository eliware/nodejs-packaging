import { beforeEach, expect, jest, test } from "@jest/globals";

const runCommand = jest.fn(async () => ({ code: 0 }));
const runLoggedCommand = jest.fn(async () => ({ code: 0 }));
jest.unstable_mockModule("../../../../src/conductor/commands/run.mjs", () => ({
  default: runCommand,
}));
jest.unstable_mockModule("../../../../src/conductor/commands/logged/run.mjs", () => ({
  default: runLoggedCommand,
}));
const { default: dispatchCommand } =
  await import("../../../../src/conductor/commands/logged/dispatch.mjs");

beforeEach(() => {
  runCommand.mockClear();
  runLoggedCommand.mockClear();
});

test("dispatches commands with log paths to the logged runner", async () => {
  const options = { logPath: "/virtual/run.log", logName: "run" };
  await expect(dispatchCommand("node", ["--version"], options)).resolves.toEqual({ code: 0 });
  expect(runLoggedCommand).toHaveBeenCalledWith("node", ["--version"], options);
  expect(runCommand).not.toHaveBeenCalled();
});

test("dispatches commands without log paths to the inherited runner", async () => {
  await expect(dispatchCommand("node", ["--version"])).resolves.toEqual({ code: 0 });
  expect(runCommand).toHaveBeenCalledWith("node", ["--version"], {});
  expect(runLoggedCommand).not.toHaveBeenCalled();
});
