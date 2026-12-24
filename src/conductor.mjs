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
import publicationNotice from "./conductor/publication-notice.mjs";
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
      const { catalog, release, npmRelease, currentBaseDigest, plan, nodeVersion } =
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
        stage = "repository-commit-push";
        await runNode("bin/commit-publish-repository.mjs", [], {
          NODEJS_REPOSITORY_ROOT: repositoryRoot,
          ...(liveRepositoryRoot ? { NODEJS_LIVE_REPOSITORY_ROOT: liveRepositoryRoot } : {}),
        });
        stage = "image-latest";
        await runNode("bin/build-image.mjs", ["--version", nodeVersion, "--publish-latest"]);
        await publicationNotice({ stateRoot }).deliver(repositoryRoot, nodeVersion);
        await notifyConductor({
          title: "No updates available",
          description:
            "No package or image changes were found. The mutable image tag was synchronized.",
          status: "success",
          fields: [
            { name: "Run", value: runId },
            { name: "Status", value: "No-op" },
            { name: "Node.js", value: release.node_version },
            { name: "npm", value: npmRelease.version },
          ],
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
        stateRoot,
        previousImageDigest:
          catalog?.stable?.latest?.image?.digest ||
          catalog?.images?.find(
            (image) => image.node_version === catalog?.stable?.latest?.node_version,
          )?.digest,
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
