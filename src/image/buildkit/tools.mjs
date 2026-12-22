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

function registryDigest(image, run = runImageTool) {
  const digest = run("skopeo", ["inspect", "--format", "{{.Digest}}", `docker://${image}`]);
  if (!/^sha256:[a-f0-9]{64}$/.test(digest))
    throw new Error("Registry did not return a valid image digest");
  return digest;
}

function promoteImage(repository, digest, run = runImageTool) {
  if (!/^sha256:[a-f0-9]{64}$/.test(digest)) throw new Error("Invalid image digest");
  run("skopeo", [
    "copy",
    "--all",
    "--preserve-digests",
    `docker://${repository}@${digest}`,
    `docker://${repository}:latest`,
  ]);
  const latest = registryDigest(`${repository}:latest`, run);
  if (latest !== digest) throw new Error(`latest image digest ${latest} does not match ${digest}`);
  return latest;
}

export default function createBuildkitTools() {
  return { runImageTool, buildkitConnection, registryDigest, promoteImage };
}
