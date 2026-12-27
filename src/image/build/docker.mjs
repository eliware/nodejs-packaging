import runDocker from "../docker.mjs";
import buildImage from "../build-image.mjs";
import publishBuiltImage from "../docker/publish.mjs";
import verifyBuiltImage from "../docker/runtime-check.mjs";

export default async function buildDockerBackend(input) {
  const {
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
    deferLatest,
    args,
    context,
    target,
  } = input;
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
  verifyBuiltImage({ runDocker, image, version, npmVersion: publishedRelease.npm.version });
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
    deferLatest,
  });
}
