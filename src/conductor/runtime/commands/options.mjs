import path from "node:path";

export default function createConductorCommandOptions(root, runId) {
  let sequence = 0;
  const logRoot = process.env.NODEJS_CONDUCTOR_LOG_ROOT || path.join(root, "artifacts/logs");
  const logOptions = (name) =>
    runId
      ? {
          logPath: path.join(logRoot, runId, `${String(++sequence).padStart(3, "0")}-${name}.log`),
          logName: name,
        }
      : {};
  const runEnvironment = (extra = {}) => ({
    ...process.env,
    ...extra,
    ...(runId
      ? {
          NODEJS_CONDUCTOR_LOG_DIR: path.join(logRoot, runId),
          NODEJS_CONDUCTOR_RUN_ID: runId,
        }
      : {}),
  });
  return { logOptions, runEnvironment };
}
