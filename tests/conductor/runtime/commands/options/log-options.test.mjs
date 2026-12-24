import path from "node:path";
import { expect, test } from "@jest/globals";
import createCommandLogOptions from "../../../../../src/conductor/runtime/commands/options/log-options.mjs";

test("creates ordered log paths for a conductor run", () => {
  const logOptions = createCommandLogOptions("/repo", "run-1");
  expect(logOptions("build")).toEqual({
    logPath: path.join("/repo", "artifacts/logs/run-1/001-build.log"),
    logName: "build",
  });
  expect(logOptions("publish").logPath).toBe(
    path.join("/repo", "artifacts/logs/run-1/002-publish.log"),
  );
});

test("omits log metadata when no run ID exists", () => {
  expect(createCommandLogOptions("/repo")("build")).toEqual({});
});

test("uses a persistent log root when configured", () => {
  const previous = process.env.NODEJS_CONDUCTOR_LOG_ROOT;
  process.env.NODEJS_CONDUCTOR_LOG_ROOT = "/persistent/logs";
  try {
    const logOptions = createCommandLogOptions("/repo", "run-2");
    expect(logOptions("build").logPath).toBe(
      path.join("/persistent/logs", "run-2", "001-build.log"),
    );
  } finally {
    if (previous === undefined) delete process.env.NODEJS_CONDUCTOR_LOG_ROOT;
    else process.env.NODEJS_CONDUCTOR_LOG_ROOT = previous;
  }
});
