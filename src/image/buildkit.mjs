import createBuildkitTools from "./buildkit/tools.mjs";
import createBuildkitRegistry from "./buildkit/registry.mjs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import createImageRecordData from "./record-data.mjs";
import writeImageRecord from "./record.mjs";
import resolveImageOutputPath from "./output-path.mjs";
import withBuilder from "./buildkit/pool.mjs";
import runBuild from "./buildkit/run.mjs";

const { runImageTool, buildkitConnection } = createBuildkitTools();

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
    const registryTools = createBuildkitRegistry(run);
    if (
      !/^sha256:[a-f0-9]{64}$/.test(registry || "") ||
      registryTools.registryDigest(image) !== registry
    )
      throw new Error("BuildKit image digest does not match the registry");
    if (!deferLatest) registryTools.promoteImage(target.image, registry);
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
  return {
    runImageTool,
    buildkitConnection,
    registryDigest: (image, run = runImageTool) =>
      createBuildkitRegistry(run).registryDigest(image),
    promoteImage: (repository, digest, run = runImageTool) =>
      createBuildkitRegistry(run).promoteImage(repository, digest),
    buildWithBuildkit,
  };
}
