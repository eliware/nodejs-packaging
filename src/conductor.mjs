#!/usr/bin/env node
import discoverLatestRelease from "./discover/release.mjs";
import discoverLatestNpm from "./discover/npm.mjs";
import prepareReleasePlan from "./conductor/release/plan.mjs";
import generateReleaseReport from "./report/generate.mjs";
import runRelease from "./conductor/release/run.mjs";
import conductorRuntime from "./conductor/runtime.mjs";
import createConductorDependencies from "./conductor/runtime/dependencies.mjs";
import runConductorBoundary from "./conductor/failure-handling.mjs";
export default async function runConductor({
  root,
  repositoryRoot,
  repositoryUrl,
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
    repositoryUrl,
    baseImage,
    runId,
    notifyConductor,
    commands,
  });
  const { checkpoint, acquireLock, releaseLock, saveState, getJson } = runtime;
  const { getBaseImageDigest, waitForPublishedRelease, runNode, runNodeCapture } = runtime;
  await runConductorBoundary({
    run: async () => {
      lockHeld = await acquireLock(lockPath);
      if (!dryRun && !hasDiscordWebhook())
        throw new Error("DISCORD_WEBHOOK is not configured in the conductor environment");
      if (!repositoryUrl.startsWith("https://"))
        throw new Error("NODEJS_REPOSITORY_URL must use HTTPS");
      if (!dryRun) {
        const repositoryEndpoint = new URL(repositoryUrl);
        if (
          repositoryEndpoint.origin !== "https://nodejs.eliware.org" ||
          repositoryEndpoint.pathname !== "/" ||
          repositoryEndpoint.search ||
          repositoryEndpoint.hash
        )
          throw new Error("wet runs require the production Node.js service URL");
      }
      const { release, npmRelease, currentBaseDigest, plan, nodeVersion } =
        await prepareReleasePlan({
          repositoryUrl,
          runId,
          getJson,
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
        await runNode("bin/build-image.mjs", ["--version", nodeVersion, "--publish-latest"]);
        stage = "repository-commit-push";
        await runNode("bin/commit-publish-repository.mjs", [], {
          NODEJS_REPOSITORY_ROOT: repositoryRoot,
        });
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
