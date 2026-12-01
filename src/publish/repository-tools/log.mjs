import path from "node:path";
import writeCommandLog from "../../conductor/commands/log.mjs";
import redactCommandOutput from "../../conductor/commands/redact.mjs";

export default async function writeRepositoryToolLog({ output, stagingRoot, env }) {
  const logDirectory = env.NODEJS_CONDUCTOR_LOG_DIR;
  const runId = env.NODEJS_CONDUCTOR_RUN_ID;
  if (!logDirectory || !runId) return;
  await writeCommandLog({
    file: path.join(stagingRoot, "metadata/logs", runId, "repository-tools.log"),
    name: "repository tools",
    stdout: redactCommandOutput(output.join("\n"), env),
  });
}
