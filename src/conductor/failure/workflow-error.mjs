import setFailureExitStatus from "./exit-status.mjs";
import reportReportingError from "./reporting-error.mjs";

export default async function handleWorkflowFailure(error, failureState, reportFailure, log) {
  setFailureExitStatus();
  try {
    await reportFailure({ error, ...failureState, log });
  } catch (reportError) {
    reportReportingError(reportError, log);
  }
}
