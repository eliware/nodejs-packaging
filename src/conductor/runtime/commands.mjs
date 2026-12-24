import path from "node:path";
import createConductorCommandOptions from "./commands/options.mjs";

export default function conductorCommands({ root, commands, runId, signal }) {
  const { logOptions, runEnvironment } = createConductorCommandOptions(root, runId);
  const { runCommand, runCommandCapture } = commands;

  async function runNode(script, args = [], extraEnv = {}) {
    return runCommand(process.execPath, [path.join(root, script), ...args], {
      cwd: root,
      ...logOptions(path.basename(script, ".mjs")),
      env: runEnvironment(extraEnv),
      ...(signal ? { signal } : {}),
    });
  }

  async function runNodeCapture(script, args = []) {
    return runCommandCapture(process.execPath, [path.join(root, script), ...args], {
      cwd: root,
      ...logOptions(path.basename(script, ".mjs")),
      ...(runId ? { env: runEnvironment() } : {}),
      ...(signal ? { signal } : {}),
    });
  }

  return { runNode, runNodeCapture };
}
