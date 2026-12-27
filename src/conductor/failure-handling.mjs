import reportConductorFailure from "./failure/report.mjs";
import handleCleanupFailure from "./failure/cleanup-error.mjs";
import handleWorkflowFailure from "./failure/workflow-error.mjs";

export default async function runConductorBoundary({
  run,
  getFailureState,
  cleanup,
  log = console,
  reportFailure = reportConductorFailure,
}) {
  let failure;
  try {
    return await run();
  } catch (error) {
    failure = error;
    const failureState = getFailureState();
    await handleWorkflowFailure(error, failureState, reportFailure, log);
  } finally {
    try {
      await cleanup();
    } catch (error) {
      await handleCleanupFailure({ error, failure, getFailureState, reportFailure, log });
    }
  }
}
