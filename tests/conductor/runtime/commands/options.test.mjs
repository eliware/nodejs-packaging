import path from "node:path";
import { expect, test } from "@jest/globals";
import createConductorCommandOptions from "../../../../src/conductor/runtime/commands/options.mjs";

test("composes command log and environment options", () => {
  const { logOptions, runEnvironment } = createConductorCommandOptions("/repo", "run-1");
  expect(logOptions("build").logPath).toBe(
    path.join("/repo", "artifacts/logs/run-1/001-build.log"),
  );
  expect(runEnvironment().NODEJS_CONDUCTOR_RUN_ID).toBe("run-1");
});
