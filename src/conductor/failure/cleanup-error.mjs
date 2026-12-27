import setFailureExitStatus from "./exit-status.mjs";

export default async function handleCleanupFailure({
  error,
  failure,
  getFailureState,
  reportFailure,
  log,
}) {
  setFailureExitStatus();
  if (failure) {
    log.error(`[conductor] cleanup failed: ${error.message}`);
    return;
  }
  await reportFailure({ error, ...getFailureState(), log });
}
