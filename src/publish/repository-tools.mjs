import { spawnSync } from "node:child_process";
import redactCommandOutput from "../conductor/commands/redact.mjs";
import writeRepositoryToolLog from "./repository-tools/log.mjs";

export default async function runRepositoryTool({
  command,
  args,
  extraEnv = {},
  stagingRoot,
  output,
  env = process.env,
}) {
  const commandEnv = { ...env, ...extraEnv };
  const result = spawnSync(command, args, { encoding: "utf8", env: commandEnv });
  if (result.error) {
    output.push(`${command}: ${result.error.message}`);
    await writeRepositoryToolLog({ output, stagingRoot, env: commandEnv });
    throw result.error;
  }
  output.push(`$ ${command}\n${result.stdout || ""}${result.stderr || ""}`);
  await writeRepositoryToolLog({ output, stagingRoot, env: commandEnv });
  if (result.status !== 0)
    throw new Error(
      `${command} exited with status ${result.status}: ${redactCommandOutput(result.stderr || "", commandEnv)}`,
    );
  return result;
}
