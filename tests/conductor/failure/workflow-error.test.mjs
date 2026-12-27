import { expect, jest, test } from "@jest/globals";
import handleWorkflowFailure from "../../../src/conductor/failure/workflow-error.mjs";

test("sets failure status and reports the workflow error", async () => {
  const oldStatus = process.exitCode;
  const reportFailure = jest.fn();
  const error = new Error("workflow failed");
  try {
    process.exitCode = 0;
    await handleWorkflowFailure(error, { stage: "publish" }, reportFailure, { error: jest.fn() });
    expect(process.exitCode).toBe(1);
    expect(reportFailure).toHaveBeenCalledWith(
      expect.objectContaining({ error, stage: "publish" }),
    );
  } finally {
    process.exitCode = oldStatus;
  }
});
