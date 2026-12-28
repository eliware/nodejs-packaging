import runConductorBoundary from "./failure-handling.mjs";

export default async function runConductorWithBoundary({
  lockPath,
  acquireLock,
  releaseLock,
  dryRun,
  runId,
  notifyConductor,
  run,
}) {
  let stage = "preflight";
  let lockHeld = false;
  await runConductorBoundary({
    run: async () => {
      lockHeld = await acquireLock(lockPath);
      await run({ setStage: (value) => (stage = value) });
    },
    getFailureState: () => ({ stage, dryRun, runId, notifyConductor }),
    cleanup: async () => {
      if (lockHeld) await releaseLock(lockPath);
    },
  });
}
