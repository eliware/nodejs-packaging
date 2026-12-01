import path from "node:path";

export default function createConductorCommandOptions(root, runId) {
  let sequence = 0;
  const logOptions = (name) =>
    runId
      ? {
          logPath: path.join(
            root,
            "artifacts/logs",
            runId,
            `${String(++sequence).padStart(3, "0")}-${name}.log`,
          ),
          logName: name,
        }
      : {};
  const runEnvironment = (extra = {}) => ({
    ...process.env,
    ...extra,
    ...(runId
      ? {
          NODEJS_CONDUCTOR_LOG_DIR: path.join(root, "artifacts/logs", runId),
          NODEJS_CONDUCTOR_RUN_ID: runId,
        }
      : {}),
  });
  return { logOptions, runEnvironment };
}
