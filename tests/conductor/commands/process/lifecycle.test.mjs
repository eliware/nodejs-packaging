import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { expect, jest, test } from "@jest/globals";

const spawn = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ spawn }));
const { default: runProcess } =
  await import("../../../../src/conductor/commands/process/lifecycle.mjs");

function childWith({
  streams = true,
  event = "exit",
  values = [0, null],
  lateStreams = false,
} = {}) {
  const child = new EventEmitter();
  if (streams) {
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
  }
  process.nextTick(() => {
    if (event === "error") {
      child.emit("error", ...values);
      child.emit("close", null, null);
      return;
    }
    if (lateStreams) child.emit("exit", ...values);
    const close = () => {
      if (streams) {
        child.stdout.end("out");
        child.stderr.end("err");
      }
      if (!lateStreams) child.emit("exit", ...values);
      child.emit("close", ...values);
    };
    close();
  });
  return child;
}

const handlers = {
  onStdout: jest.fn(),
  onStderr: jest.fn(),
  onError: jest.fn(),
  onExit: jest.fn(async () => ""),
};

test("resolves successful process lifecycle details", async () => {
  Object.values(handlers).forEach((handler) => handler.mockClear());
  spawn.mockImplementationOnce(() => childWith({ streams: false }));
  await expect(
    runProcess("node", ["script.mjs"], {
      cwd: "/virtual",
      env: {},
      stdio: ["ignore", "pipe", "pipe"],
      ...handlers,
    }),
  ).resolves.toEqual({ code: 0, stdout: "", stderr: "" });
  expect(spawn).toHaveBeenCalledWith("node", ["script.mjs"], {
    cwd: "/virtual",
    env: {},
    stdio: ["ignore", "pipe", "pipe"],
  });
  expect(handlers.onExit).toHaveBeenCalledWith({
    code: 0,
    signal: null,
    stdout: "",
    stderr: "",
  });
});

test("includes captured output details in command failures", async () => {
  Object.values(handlers).forEach((handler) => handler.mockClear());
  handlers.onExit.mockResolvedValueOnce(": safe error");
  spawn.mockImplementationOnce(() => childWith({ values: [2, null] }));
  await expect(
    runProcess("/usr/bin/tool", [], {
      env: process.env,
      ...handlers,
    }),
  ).rejects.toThrow("tool exited with code 2 : safe error");
});

test("rejects process errors and output-handler errors", async () => {
  const failure = new Error("spawn failed");
  spawn.mockImplementationOnce(() =>
    childWith({ streams: false, event: "error", values: [failure] }),
  );
  await expect(
    runProcess("tool", [], { env: process.env, stdio: "inherit", ...handlers }),
  ).rejects.toBe(failure);

  const loggingFailure = new Error("log failed");
  handlers.onError.mockRejectedValueOnce(loggingFailure);
  spawn.mockImplementationOnce(() =>
    childWith({ streams: false, event: "error", values: [failure] }),
  );
  await expect(
    runProcess("tool", [], { env: process.env, stdio: "inherit", ...handlers }),
  ).rejects.toBe(loggingFailure);

  handlers.onExit.mockRejectedValueOnce(loggingFailure);
  spawn.mockImplementationOnce(() => childWith());
  await expect(
    runProcess("tool", [], { env: process.env, stdio: "inherit", ...handlers }),
  ).rejects.toBe(loggingFailure);
});

test("waits for stream closure before returning captured output", async () => {
  Object.values(handlers).forEach((handler) => handler.mockClear());
  spawn.mockImplementationOnce(() => childWith({ lateStreams: true }));
  await expect(
    runProcess("tool", [], { env: process.env, stdio: ["ignore", "pipe", "pipe"], ...handlers }),
  ).resolves.toEqual({ code: 0, stdout: "out", stderr: "err" });
  expect(handlers.onExit).toHaveBeenCalledWith({
    code: 0,
    signal: null,
    stdout: "out",
    stderr: "err",
  });
});

test("rejects when an output callback throws", async () => {
  const failure = new Error("output callback failed");
  handlers.onStdout.mockImplementationOnce(() => {
    throw failure;
  });
  spawn.mockImplementationOnce(() => childWith());
  await expect(runProcess("tool", [], { env: process.env, ...handlers })).rejects.toBe(failure);
});
