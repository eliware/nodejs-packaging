import { expect, jest, test } from "@jest/globals";
import createOutputHandlers from "../../../../../src/conductor/commands/process/output/handlers.mjs";

test("waits for asynchronous handlers and ignores absent handlers", async () => {
  const onStderr = jest.fn(async () => {});
  const handlers = createOutputHandlers(undefined, onStderr);
  handlers.stdout("out");
  handlers.stderr("err");
  await expect(handlers.wait()).resolves.toBeUndefined();
  expect(onStderr).toHaveBeenCalledWith("err");
});

test("dispatches synchronous handlers", async () => {
  const onStdout = jest.fn();
  const handlers = createOutputHandlers(onStdout);
  handlers.stdout("out");
  await expect(handlers.wait()).resolves.toBeUndefined();
  expect(onStdout).toHaveBeenCalledWith("out");
});

test.each(["throws", "rejects"])("reports handler errors when the handler %s", async (mode) => {
  const failure = new Error("output handler failed");
  const handler =
    mode === "throws"
      ? () => {
          throw failure;
        }
      : () => Promise.reject(failure);
  const handlers = createOutputHandlers(handler);
  handlers.stdout("out");
  await expect(handlers.wait()).rejects.toBe(failure);
});
