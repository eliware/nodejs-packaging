export default async function recoverNoOpRelease({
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
}) {
  setStage("repository-commit-push");
  await runNode("bin/commit-publish-repository.mjs", [], {
    NODEJS_REPOSITORY_ROOT: repositoryRoot,
    ...(liveRepositoryRoot ? { NODEJS_LIVE_REPOSITORY_ROOT: liveRepositoryRoot } : {}),
  });
  setStage("image-latest");
  await runNode("bin/build-image.mjs", ["--version", nodeVersion, "--publish-latest"]);
  await saveState({
    run_id: runId,
    stage: "complete",
    node_version: nodeVersion,
    npm_version: npmRelease.version,
    completed: new Date().toISOString(),
  });
  await notifyConductor({
    title: "No updates available",
    description: "No package or image changes were found. The mutable image tag was synchronized.",
    status: "success",
    fields: [
      { name: "Run", value: runId },
      { name: "Status", value: "No-op" },
      { name: "Node.js", value: release.node_version },
      { name: "npm", value: npmRelease.version },
    ],
  });
}
