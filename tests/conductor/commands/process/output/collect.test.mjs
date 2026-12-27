import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { expect, jest, test } from "@jest/globals";
import collectChildOutput from "../../../../../src/conductor/commands/process/output/collect.mjs";

test("collects child output and dispatches each stream chunk", () => {
  const child = new EventEmitter();
  child.stdout = new PassThrough();
  child.stderr = new PassThrough();
  const output = { stdout: "", stderr: "" };
  const onStdout = jest.fn();
  const onStderr = jest.fn();
  collectChildOutput(child, output, onStdout, onStderr);
  child.stdout.write("out");
  child.stderr.write("err");
  expect(output).toEqual({ stdout: "out", stderr: "err" });
  expect(onStdout).toHaveBeenCalledWith("out");
  expect(onStderr).toHaveBeenCalledWith("err");
});

test("keeps empty output when child streams are inherited", () => {
  const output = { stdout: "", stderr: "" };
  expect(collectChildOutput(new EventEmitter(), output, jest.fn(), jest.fn())).toEqual(output);
});
