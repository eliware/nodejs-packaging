import { expect, test } from "@jest/globals";
import formatProcessFailure from "../../../src/conductor/commands/process-failure.mjs";

test("formats named process failures with callback detail", () => {
  expect(
    formatProcessFailure({
      command: "/usr/bin/tool",
      code: 2,
      signal: null,
      failureDetail: ": safe error",
    }),
  ).toBe("tool exited with code 2 : safe error");
});

test("formats signal failures with a configured failure name", () => {
  expect(
    formatProcessFailure({
      command: "tool",
      code: null,
      signal: "SIGTERM",
      failureDetail: ": stopped",
      failureName: "package build",
    }),
  ).toBe("package build exited with code signal SIGTERM: stopped");
});
