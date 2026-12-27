import { expect, jest, test } from "@jest/globals";
import handleCleanupFailure from "../../../src/conductor/failure/cleanup-error.mjs";

test("reports cleanup failures when the workflow succeeded", async () => {
  const oldStatus = process.exitCode;
  const reportFailure = jest.fn();
  try {
    process.exitCode = 0;
    await handleCleanupFailure({
      error: new Error("cleanup failed"),
      failure: undefined,
      getFailureState: () => ({ stage: "cleanup" }),
      reportFailure,
      log: { error: jest.fn() },
    });
    expect(process.exitCode).toBe(1);
    expect(reportFailure).toHaveBeenCalledWith(
      expect.objectContaining({ stage: "cleanup", error: expect.any(Error) }),
    );
  } finally {
    process.exitCode = oldStatus;
  }
});

test("logs cleanup failures after a workflow failure", async () => {
  const log = { error: jest.fn() };
  const reportFailure = jest.fn();
  const oldStatus = process.exitCode;
  try {
    process.exitCode = 0;
    await handleCleanupFailure({
      error: new Error("cleanup failed"),
      failure: new Error("workflow failed"),
      getFailureState: jest.fn(),
      reportFailure,
      log,
    });
    expect(process.exitCode).toBe(1);
    expect(log.error).toHaveBeenCalledWith("[conductor] cleanup failed: cleanup failed");
    expect(reportFailure).not.toHaveBeenCalled();
  } finally {
    process.exitCode = oldStatus;
  }
});
