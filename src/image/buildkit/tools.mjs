import { spawnSync } from "node:child_process";

function runImageTool(command, args, run = spawnSync) {
  const result = run(command, args, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
  return result.stdout.trim();
}

function buildkitConnection(env) {
  const names = ["BUILDKIT_HOST", "BUILDKIT_TLS_CA", "BUILDKIT_TLS_CERT", "BUILDKIT_TLS_KEY"];
  if (names.some((name) => !env[name]))
    throw new Error("BuildKit requires a host and all three TLS file paths");
  return [
    "--addr",
    env.BUILDKIT_HOST,
    "--tlscacert",
    env.BUILDKIT_TLS_CA,
    "--tlscert",
    env.BUILDKIT_TLS_CERT,
    "--tlskey",
    env.BUILDKIT_TLS_KEY,
  ];
}

export default function createBuildkitTools() {
  return { runImageTool, buildkitConnection };
}
