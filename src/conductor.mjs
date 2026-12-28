#!/usr/bin/env node
import discoverLatestRelease from "./discover/release.mjs";
import discoverLatestNpm from "./discover/npm.mjs";
import prepareReleasePlan from "./conductor/release/plan.mjs";
import generateReleaseReport from "./report/generate.mjs";
import runRelease from "./conductor/release/run.mjs";
import conductorRuntime from "./conductor/runtime.mjs";
import createConductorDependencies from "./conductor/runtime/dependencies.mjs";
import runConductorBoundary from "./conductor/failure-handling.mjs";
import validateConductorPreflight from "./conductor/runtime/preflight.mjs";
import recoverNoOpRelease from "./conductor/release/no-op.mjs";
export default async function runConductor({
  root,
  repositoryRoot,
  liveRepositoryRoot,
  baseImage,
  dryRun,
  stateRoot,
  lockPath,
  runId,
}) {
  let stage = "preflight";
  let lockHeld = false;
  const { hasDiscordWebhook, notifyConductor, commands } = createConductorDependencies();
  const runtime = conductorRuntime({
    root,
    stateRoot,
    repositoryRoot,
    baseImage,
    runId,
    notifyConductor,
    commands,
  });
  const { checkpoint, acquireLock, releaseLock, saveState } = runtime;
  const { getBaseImageDigest, waitForPublishedRelease, runNode, runNodeCapture } = runtime;
  await runConductorBoundary({
    run: async () => {
      lockHeld = await acquireLock(lockPath);
      await validateConductorPreflight({ dryRun, hasDiscordWebhook });
      const { release, npmRelease, currentBaseDigest, plan, nodeVersion } =
        await prepareReleasePlan({
          repositoryRoot,
          runId,
          getBaseImageDigest,
          saveState,
          setStage: (value) => {
            stage = value;
          },
          discoverNode: discoverLatestRelease,
          discoverNpm: discoverLatestNpm,
        });
      if (dryRun) {
        console.log(
          `[conductor] dry-run passed; ${plan.noOp ? "no build is needed" : `would build RPM=${plan.buildRpm} and image=${plan.buildImage}`}`,
        );
        return;
      }
      if (plan.noOp) {
        await recoverNoOpRelease({
          release,
          npmRelease,
          runId,
          nodeVersion,
          repositoryRoot,
          liveRepositoryRoot,
          runNode,
          saveState,
          notifyConductor,
          setStage: (value) => {
            stage = value;
          },
        });
        return;
      }

      await runRelease({
        plan,
        nodeVersion,
        release,
        npmRelease,
        currentBaseDigest,
        repositoryRoot,
        liveRepositoryRoot,
        root,
        runId,
        runNode,
        runNodeCapture,
        waitForPublishedRelease,
        saveState,
        checkpoint,
        generateReleaseReport,
        notifyConductor,
        setStage: (value) => {
          stage = value;
        },
      });
    },
    getFailureState: () => ({ stage, dryRun, runId, notifyConductor }),
    cleanup: async () => {
      if (lockHeld) await releaseLock(lockPath);
    },
  });
}
