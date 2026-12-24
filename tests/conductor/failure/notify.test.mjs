import { expect, jest, test } from "@jest/globals";
import notifyConductorFailure from "../../../src/conductor/failure/notify.mjs";

test("sends a failure notice with run, stage, and error details", async () => {
  const notifyConductor = jest.fn();
  await notifyConductorFailure({
    error: new Error("release failed"),
    stage: "publish",
    runId: "run-1",
    notifyConductor,
    log: { error: jest.fn() },
  });
  expect(notifyConductor).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "Node.js conductor publish failed",
      fields: [
        { name: "Run", value: "run-1" },
        { name: "Stage", value: "publish" },
        { name: "Error", value: "release failed" },
      ],
    }),
  );
});

test("logs notification errors without rejecting failure handling", async () => {
  const log = { error: jest.fn() };
  await expect(
    notifyConductorFailure({
      error: new Error("release failed"),
      stage: "publish",
      runId: "run-2",
      notifyConductor: jest.fn().mockRejectedValue(new Error("webhook unavailable")),
      log,
    }),
  ).resolves.toBeUndefined();
  expect(log.error).toHaveBeenCalledWith(
    "[conductor] failure notification failed: webhook unavailable",
  );
});
