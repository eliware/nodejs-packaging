import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { expect, jest, test } from "@jest/globals";
import collectProcessOutput from "../../../../src/conductor/commands/process/output.mjs";

test("composes stream collection with callback handling", async () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  const onStdout = jest.fn(async () => {});
  const onStderr = jest.fn();
  const output = collectProcessOutput(child, onStdout, onStderr);
  child.stdout.end("out");
  child.stderr.end("err");
  await output.waitForHandlers();
  expect(output).toEqual({ stdout: "out", stderr: "err" });
  expect(onStdout).toHaveBeenCalledWith("out");
  expect(onStderr).toHaveBeenCalledWith("err");
});
