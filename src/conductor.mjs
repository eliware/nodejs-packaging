#!/usr/bin/env node
import discoverLatestRelease from "./discover/release.mjs";
import discoverLatestNpm from "./discover/npm.mjs";
import prepareReleasePlan from "./conductor/release/plan.mjs";
import generateReleaseReport from "./report/generate.mjs";
import runRelease from "./conductor/release/run.mjs";
import conductorRuntime from "./conductor/runtime.mjs";
import createConductorDependencies from "./conductor/runtime/dependencies.mjs";
import runConductorWithBoundary from "./conductor/boundary.mjs";
import validateConductorPreflight from "./conductor/runtime/preflight.mjs";
import recoverNoOpRelease from "./conductor/release/no-op.mjs";
import formatDryRunStatus from "./conductor/dry-run.mjs";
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
  await runConductorWithBoundary({
    lockPath,
    acquireLock,
    releaseLock,
    dryRun,
    runId,
    notifyConductor,
    run: async ({ setStage }) => {
      await validateConductorPreflight({ dryRun, hasDiscordWebhook });
      const { release, npmRelease, currentBaseDigest, plan, nodeVersion } =
        await prepareReleasePlan({
          repositoryRoot,
          runId,
          getBaseImageDigest,
          saveState,
          setStage,
          discoverNode: discoverLatestRelease,
          discoverNpm: discoverLatestNpm,
        });
      if (dryRun) {
        console.log(formatDryRunStatus(plan));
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
          setStage,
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
        setStage,
      });
    },
  });
}
