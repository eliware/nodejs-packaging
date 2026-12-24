import { mkdtemp, readFile, rm } from "node:fs/promises";
import { createHash } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import loadLocalRelease from "../repository/local-release.mjs";
import runDocker from "./docker.mjs";
import getBaseImageDigest from "./base-image.mjs";
import buildImage from "./build-image.mjs";
import publishLatestImageCommand from "./publish/command.mjs";
import publishBuiltImage from "./docker/publish.mjs";
import verifyBuiltImage from "./docker/runtime-check.mjs";
import createBaseImageCommands from "./runtime/commands.mjs";
import parseImageArguments from "./arguments.mjs";
import createBuildkit from "./buildkit.mjs";
import runImageBackend from "./backend.mjs";
export default async function main(argv = process.argv.slice(2)) {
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

  const { publishedRelease, generationId, rpmPath } = await loadLocalRelease(
    repositoryRoot,
    version,
  );
  const [rpmData, publicKeyData] = await Promise.all([
    readFile(rpmPath),
    readFile(path.join(repositoryRoot, "keys/RPM-GPG-KEY-ELIWARE-NODEJS")),
  ]);
  const rpmSha256 = createHash("sha256").update(rpmData).digest("hex");
  if (rpmSha256 !== publishedRelease.package.sha256)
    throw new Error("local RPM checksum does not match the active repository catalog");

  if (!/^[a-f0-9]{64}$/.test(publishedRelease.source?.sha256 || ""))
    throw new Error("local release does not provide a valid source checksum");
  const image = `${target.image}:${version}`;
  const baseImage = "quay.io/centos/centos:stream10";
  const baseDigest = await getBaseImageDigest({
    baseImage,
    ...createBaseImageCommands(runDocker),
  });
  const expectedBaseDigest = args.get("base-digest");
  if (expectedBaseDigest && baseDigest !== expectedBaseDigest)
    throw new Error(
      `CentOS base image changed during the conductor run: expected ${expectedBaseDigest}, found ${baseDigest}`,
    );
  const context = await mkdtemp(path.join(os.tmpdir(), "centos10-node26-image-"));
  try {
    await runImageBackend({
      backend: process.env.NODEJS_IMAGE_BACKEND,
      buildBuildkit: async () => {
        await createBuildkit().buildWithBuildkit({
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
        });
      },
      buildDocker: async () => {
        await buildImage({
          publishedRelease,
          runDocker,
          root,
          version,
          rpmData,
          publicKeyData,
          generationId,
          image,
          baseDigest,
          context,
        });

        verifyBuiltImage({
          runDocker,
          image,
          version,
          npmVersion: publishedRelease.npm.version,
        });

        await publishBuiltImage({
          image,
          target,
          pushImage,
          version,
          root,
          args,
          publishedRelease,
          baseImage,
          baseDigest,
          runDocker,
          deferLatest: args.has("defer-latest"),
        });
      },
    });
  } finally {
    await rm(context, { recursive: true, force: true });
  }
}
