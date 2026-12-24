import path from "node:path";

export default function createCommandEnvironment(root, runId) {
  const logRoot = process.env.NODEJS_CONDUCTOR_LOG_ROOT || path.join(root, "artifacts/logs");
  return (extra = {}) => ({
    ...process.env,
    ...extra,
    ...(runId
      ? {
          NODEJS_CONDUCTOR_LOG_DIR: path.join(logRoot, runId),
          NODEJS_CONDUCTOR_RUN_ID: runId,
        }
      : {}),
  });
}
