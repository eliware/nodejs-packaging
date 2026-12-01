import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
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

test("runs commands with inherited streams and explicit settings", async () => {
  spawn.mockImplementationOnce(() => childWith("exit", 0, null));
  await expect(runCommand("node", ["script.mjs"], { env: {}, cwd: "/virtual" })).resolves.toEqual({
    code: 0,
  });
  expect(spawn).toHaveBeenCalledWith("node", ["script.mjs"], {
    cwd: "/virtual",
    env: {},
    stdio: "inherit",
  });
});

test("discards any unexpected output from inherited child streams", async () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  spawn.mockImplementationOnce(() => {
    process.nextTick(() => {
      child.stdout.end("ignored stdout");
      child.stderr.end("ignored stderr");
      child.emit("exit", 0, null);
      child.emit("close", 0, null);
    });
    return child;
  });
  await expect(runCommand("node", [])).resolves.toEqual({ code: 0 });
});

test("reports command exit, signal, and spawn failures", async () => {
  spawn.mockImplementationOnce(() => childWith("exit", 7, null));
  await expect(runCommand("node", [])).rejects.toThrow("node exited with code 7 ");
  spawn.mockImplementationOnce(() => childWith("exit", null, "SIGTERM"));
  await expect(runCommand("node", [])).rejects.toThrow("node exited with code signal SIGTERM");
  spawn.mockImplementationOnce(() => childWith("error", new Error("spawn failed")));
  await expect(runCommand("node", [])).rejects.toThrow("spawn failed");
});
