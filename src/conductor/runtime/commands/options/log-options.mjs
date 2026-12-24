import path from "node:path";

export default function createCommandLogOptions(root, runId) {
  let sequence = 0;
  const logRoot = process.env.NODEJS_CONDUCTOR_LOG_ROOT || path.join(root, "artifacts/logs");
  return (name) =>
    runId
      ? {
          logPath: path.join(logRoot, runId, `${String(++sequence).padStart(3, "0")}-${name}.log`),
          logName: name,
        }
      : {};
}
