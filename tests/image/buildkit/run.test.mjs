import { EventEmitter } from "node:events";
import { expect, jest, test } from "@jest/globals";

const spawn = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ spawn }));
const { default: runBuild } = await import("../../../src/image/buildkit/run.mjs");

test("waits for the build process and reports its exit status", async () => {
  const signal = new AbortController().signal;
  const child = new EventEmitter();
  spawn.mockReturnValue(child);
  const success = runBuild("buildctl", [], signal);
  expect(spawn).toHaveBeenCalledWith("buildctl", [], { signal, stdio: "inherit" });
  child.emit("close", 0);
  await expect(success).resolves.toBeUndefined();
  const failure = runBuild("buildctl", [], signal);
  child.emit("close", 1);
  await expect(failure).rejects.toThrow("buildctl exited with status 1");
  const error = runBuild("buildctl", [], signal);
  child.emit("error", new Error("aborted"));
  await expect(error).rejects.toThrow("aborted");
});
