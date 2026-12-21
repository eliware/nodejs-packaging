import path from "node:path";
import { expect, test } from "@jest/globals";
import createConductorCommandOptions from "../../../../src/conductor/runtime/commands/options.mjs";

test("creates ordered log paths and run environment values", () => {
  const { logOptions, runEnvironment } = createConductorCommandOptions("/repo", "run-1");
  expect(logOptions("build")).toEqual({
    logPath: path.join("/repo", "artifacts/logs/run-1/001-build.log"),
    logName: "build",
  });
  expect(runEnvironment({ TOKEN: "safe" })).toEqual(
    expect.objectContaining({
      TOKEN: "safe",
      NODEJS_CONDUCTOR_LOG_DIR: path.join("/repo", "artifacts/logs/run-1"),
      NODEJS_CONDUCTOR_RUN_ID: "run-1",
    }),
  );
});

test("omits run metadata when no run ID exists", () => {
  const { logOptions, runEnvironment } = createConductorCommandOptions("/repo");
  expect(logOptions("build")).toEqual({});
  expect(runEnvironment()).not.toHaveProperty("NODEJS_CONDUCTOR_RUN_ID");
});

test("uses a persistent log root when configured", () => {
  const previous = process.env.NODEJS_CONDUCTOR_LOG_ROOT;
  process.env.NODEJS_CONDUCTOR_LOG_ROOT = "/persistent/logs";
  try {
    const { logOptions, runEnvironment } = createConductorCommandOptions("/repo", "run-2");
    expect(logOptions("build").logPath).toBe(
      path.join("/persistent/logs", "run-2", "001-build.log"),
    );
    expect(runEnvironment().NODEJS_CONDUCTOR_LOG_DIR).toBe(path.join("/persistent/logs", "run-2"));
  } finally {
    if (previous === undefined) delete process.env.NODEJS_CONDUCTOR_LOG_ROOT;
    else process.env.NODEJS_CONDUCTOR_LOG_ROOT = previous;
  }
});
