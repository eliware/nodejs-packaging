import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import publishLatestImageCommand from "./publish/command.mjs";
import parseImageArguments from "./arguments.mjs";
import runImageBackend from "./backend.mjs";
import loadImageBuildInputs from "./build-support/inputs.mjs";
import resolveImageBuildBase from "./build-support/base.mjs";
import buildDockerBackend from "./backend/docker.mjs";
import buildBuildkitBackend from "./backend/buildkit.mjs";
export default async function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const { args, version, pushImage } = parseImageArguments(argv);

  const target = JSON.parse(await readFile(path.join(root, "build-config/target.json"), "utf8"));
  const repositoryRoot = path.resolve(
    process.env.NODEJS_REPOSITORY_ROOT || "/var/eliware/nodejs-repository",
  );
  if (args.has("publish-latest")) {
    await publishLatestImageCommand({ root, version, repository: target.image, repositoryRoot });
    return;
  }

  const { publishedRelease, generationId, rpmData, publicKeyData } = await loadImageBuildInputs(
    repositoryRoot,
    version,
  );
  const image = `${target.image}:${version}`;
  const expectedBaseDigest = args.get("base-digest");
  const { baseImage, baseDigest } = await resolveImageBuildBase(expectedBaseDigest);
  const context = await mkdtemp(path.join(os.tmpdir(), "centos10-node26-image-"));
  try {
    await runImageBackend({
      backend: process.env.NODEJS_IMAGE_BACKEND,
      buildBuildkit: () =>
        buildBuildkitBackend({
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
          deferLatest: args.has("defer-latest"),
          args,
        }),
      buildDocker: () =>
        buildDockerBackend({
          publishedRelease,
          root,
          version,
          rpmData,
          publicKeyData,
          generationId,
          image,
          baseImage,
          baseDigest,
          pushImage,
          deferLatest: args.has("defer-latest"),
          args,
          context,
          target,
        }),
    });
  } finally {
    await rm(context, { recursive: true, force: true });
  }
}
