import path from "node:path";
import { expect, test } from "@jest/globals";
import createCommandEnvironment from "../../../../../src/conductor/runtime/commands/options/environment.mjs";

test("adds run metadata and preserves child environment overrides", () => {
  const runEnvironment = createCommandEnvironment("/repo", "run-1");
  expect(runEnvironment({ TOKEN: "safe" })).toEqual(
    expect.objectContaining({
      TOKEN: "safe",
      NODEJS_CONDUCTOR_LOG_DIR: path.join("/repo", "artifacts/logs/run-1"),
      NODEJS_CONDUCTOR_RUN_ID: "run-1",
    }),
  );
});

test("omits run metadata when no run ID exists", () => {
  expect(createCommandEnvironment("/repo")()).not.toHaveProperty("NODEJS_CONDUCTOR_RUN_ID");
});

test("uses the configured log root for run metadata", () => {
  const previous = process.env.NODEJS_CONDUCTOR_LOG_ROOT;
  process.env.NODEJS_CONDUCTOR_LOG_ROOT = "/persistent/logs";
  try {
    expect(createCommandEnvironment("/repo", "run-2")().NODEJS_CONDUCTOR_LOG_DIR).toBe(
      path.join("/persistent/logs", "run-2"),
    );
  } finally {
    if (previous === undefined) delete process.env.NODEJS_CONDUCTOR_LOG_ROOT;
    else process.env.NODEJS_CONDUCTOR_LOG_ROOT = previous;
  }
});
