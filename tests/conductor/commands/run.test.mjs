import { EventEmitter } from "node:events";
import { expect, jest, test } from "@jest/globals";
const spawn = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ spawn }));
const { default: runCommand } = await import("../../../src/conductor/commands/run.mjs");

function childWith(event, ...values) {
  const child = new EventEmitter();
  process.nextTick(() => {
    child.emit(event, ...values);
    child.emit(
      event === "error" ? "close" : "close",
      ...(event === "error" ? [null, null] : values),
    );
  });
  return child;
}

test("runs commands with inherited streams and runner defaults", async () => {
  spawn.mockImplementationOnce(() => childWith("exit", 0, null));
  await expect(runCommand("node", ["script.mjs"], { cwd: "/virtual" })).resolves.toEqual({
    code: 0,
  });
  expect(spawn).toHaveBeenCalledWith("node", ["script.mjs"], {
    cwd: "/virtual",
    env: process.env,
    stdio: "inherit",
  });
  spawn.mockImplementationOnce(() => childWith("exit", 0, null));
  await expect(runCommand("node", [])).resolves.toEqual({ code: 0 });
  expect(spawn).toHaveBeenLastCalledWith("node", [], {
    cwd: undefined,
    env: process.env,
    stdio: "inherit",
  });
});
