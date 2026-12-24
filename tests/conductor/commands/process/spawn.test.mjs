import { expect, jest, test } from "@jest/globals";

const spawn = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ spawn }));
const { default: spawnCommandProcess } =
  await import("../../../../src/conductor/commands/process/spawn.mjs");

test("spawns commands with configured process options", () => {
  const child = {};
  spawn.mockReturnValueOnce(child);
  const options = { cwd: "/virtual", env: { MODE: "test" }, stdio: "pipe" };
  expect(spawnCommandProcess("node", ["script.mjs"], options)).toBe(child);
  expect(spawn).toHaveBeenCalledWith("node", ["script.mjs"], options);
});

test("uses an injected process spawner", () => {
  const child = {};
  const injected = jest.fn(() => child);
  expect(spawnCommandProcess("node", [], { spawnProcess: injected })).toBe(child);
  expect(injected).toHaveBeenCalledWith("node", [], {
    cwd: undefined,
    env: undefined,
    stdio: undefined,
  });
});

test("passes an abort signal to the child process", () => {
  const signal = new AbortController().signal;
  spawnCommandProcess("node", [], { signal });
  expect(spawn).toHaveBeenCalledWith("node", [], {
    cwd: undefined,
    env: undefined,
    stdio: undefined,
    signal,
  });
});
