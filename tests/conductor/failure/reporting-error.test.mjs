import { expect, jest, test } from "@jest/globals";
import reportReportingError from "../../../src/conductor/failure/reporting-error.mjs";

test("logs a failure when the failure report cannot be sent", () => {
  const log = { error: jest.fn() };
  reportReportingError(new Error("notification failed"), log);
  expect(log.error).toHaveBeenCalledWith(
    "[conductor] failure reporting failed: notification failed",
  );
});
