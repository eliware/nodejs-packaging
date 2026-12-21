import { spawnSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import createImageRecordData from "./record-data.mjs";
import writeImageRecord from "./record.mjs";
import resolveImageOutputPath from "./output-path.mjs";
import withBuilder from "./buildkit/pool.mjs";
import runBuild from "./buildkit/run.mjs";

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

async function buildWithBuildkit(input, dependencies = {}) {
  const run = dependencies.run || runImageTool;
  const read = dependencies.read || readFile;
  const write = dependencies.write || writeFile;
  const save = dependencies.save || writeImageRecord;
  const env = dependencies.env || process.env;
  const reserve = dependencies.reserve || withBuilder;
  const build =
    dependencies.build || (dependencies.run ? (command, args) => run(command, args) : runBuild);
  const {
    root,
    context,
    version,
    publishedRelease,
    rpmData,
    publicKeyData,
    generationId,
    target,
    baseImage,
    baseDigest,
    pushImage,
    deferLatest,
    args,
  } = input;
  await write(path.join(context, "eliware-node26.rpm"), rpmData);
  await write(path.join(context, "RPM-GPG-KEY-ELIWARE-NODEJS"), publicKeyData);
  const metadataPath = path.join(context, "buildkit-metadata.json");
  const image = `${target.image}:${version}`;
  const output = pushImage
    ? `type=image,name=${image},push=true`
    : `type=oci,dest=${path.join(context, "image.tar")}`;
  await reserve(async (host, signal) => {
    const connection = buildkitConnection({ ...env, BUILDKIT_HOST: host });
    await build(
      "buildctl",
      [
        ...connection,
        "build",
        "--frontend",
        "dockerfile.v0",
        "--local",
        `context=${context}`,
        "--local",
        `dockerfile=${path.join(root, "containers")}`,
        "--opt",
        "filename=centos10-node26.Dockerfile",
        "--opt",
        "platform=linux/amd64",
        "--opt",
        `build-arg:NODE_VERSION=${version}`,
        "--opt",
        `build-arg:NPM_VERSION=${publishedRelease.npm.version}`,
        "--opt",
        `build-arg:SOURCE_SHA256=${publishedRelease.source.sha256}`,
        "--opt",
        `build-arg:BASE_IMAGE_DIGEST=${baseDigest.slice(baseDigest.lastIndexOf("@") + 1)}`,
        "--opt",
        `build-arg:REPOSITORY_GENERATION=${generationId}`,
        "--metadata-file",
        metadataPath,
        "--output",
        output,
      ],
      signal,
    );
  });
  const metadata = JSON.parse(await read(metadataPath, "utf8"));
  const configDigest = metadata["containerimage.config.digest"];
  if (!/^sha256:[a-f0-9]{64}$/.test(configDigest || ""))
    throw new Error("BuildKit did not report a valid image config digest");
  let registry = null;
  if (pushImage) {
    registry = metadata["containerimage.digest"];
    if (!/^sha256:[a-f0-9]{64}$/.test(registry || "") || registryDigest(image, run) !== registry)
      throw new Error("BuildKit image digest does not match the registry");
    if (!deferLatest) promoteImage(target.image, registry, run);
  }
  const record = createImageRecordData({
    target,
    pushImage,
    version,
    publishedRelease,
    baseImage,
    baseDigest,
    inspect: { Id: configDigest },
    registryDigest: registry,
  });
  await save(resolveImageOutputPath(args, root, version), record);
}

export default function createBuildkit() {
  return { runImageTool, buildkitConnection, registryDigest, promoteImage, buildWithBuildkit };
}
