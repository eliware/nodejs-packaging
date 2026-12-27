import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { expect, jest, test } from "@jest/globals";
import collectProcessOutput from "../../../../src/conductor/commands/process/output.mjs";

test("collects child streams and dispatches each chunk", () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  const onStdout = jest.fn();
  const onStderr = jest.fn();
  const output = collectProcessOutput(child, onStdout, onStderr);
  child.stdout.write("out");
  child.stderr.write("err");
  expect(output).toEqual({ stdout: "out", stderr: "err" });
  expect(onStdout).toHaveBeenCalledWith("out");
  expect(onStderr).toHaveBeenCalledWith("err");
});

test("returns empty output when child streams are inherited", () => {
  expect(collectProcessOutput(new EventEmitter(), jest.fn(), jest.fn())).toEqual({
    stdout: "",
    stderr: "",
  });
});

test("ignores absent handlers and waits for asynchronous handlers", async () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  const onStderr = jest.fn(async () => {});
  const output = collectProcessOutput(child, undefined, onStderr);
  child.stdout.end("out");
  child.stderr.end("err");
  await expect(output.waitForHandlers()).resolves.toBeUndefined();
  expect(output).toEqual({ stdout: "out", stderr: "err" });
  expect(onStderr).toHaveBeenCalledWith("err");
});

test.each(["throws", "rejects"])(
  "reports output-handler errors when the handler %s",
  async (mode) => {
    const child = new EventEmitter();
    child.stdout = new PassThrough();
    const failure = new Error("output handler failed");
    const handler =
      mode === "throws"
        ? () => {
            throw failure;
          }
        : () => Promise.reject(failure);
    const output = collectProcessOutput(child, handler);
    child.stdout.end("out");
    await expect(output.waitForHandlers()).rejects.toBe(failure);
    expect(output.stdout).toBe("out");
  },
);
