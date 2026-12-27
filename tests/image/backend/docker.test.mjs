import { expect, jest, test } from "@jest/globals";
const runDocker = jest.fn();
const buildImage = jest.fn(async () => {});
const publishBuiltImage = jest.fn(async () => {});
const verifyBuiltImage = jest.fn();
jest.unstable_mockModule("../../../src/image/docker.mjs", () => ({ default: runDocker }));
jest.unstable_mockModule("../../../src/image/build-image.mjs", () => ({ default: buildImage }));
jest.unstable_mockModule("../../../src/image/docker/publish.mjs", () => ({
  default: publishBuiltImage,
}));
jest.unstable_mockModule("../../../src/image/docker/runtime-check.mjs", () => ({
  default: verifyBuiltImage,
}));
const { default: buildDockerBackend } = await import("../../../src/image/backend/docker.mjs");

test("builds, verifies, and publishes through the Docker backend", async () => {
  const input = {
    publishedRelease: { npm: { version: "12.2.3" } },
    root: "/repo",
    version: "26.15.1",
    rpmData: Buffer.from("rpm"),
    publicKeyData: Buffer.from("key"),
    generationId: "generation-1",
    image: "ghcr.io/eliware/centos10-node26:26.15.1",
    baseImage: "quay.io/centos/centos:stream10",
    baseDigest: "quay.io/centos/centos@sha256:abc",
    pushImage: true,
    deferLatest: true,
    args: new Map(),
    context: "/tmp/context",
    target: { image: "ghcr.io/eliware/centos10-node26" },
  };
  await buildDockerBackend(input);
  expect(buildImage).toHaveBeenCalledWith(
    expect.objectContaining({
      runDocker,
      publishedRelease: input.publishedRelease,
      root: input.root,
      version: input.version,
      rpmData: input.rpmData,
      publicKeyData: input.publicKeyData,
      generationId: input.generationId,
      image: input.image,
      baseDigest: input.baseDigest,
      context: input.context,
    }),
  );
  expect(verifyBuiltImage).toHaveBeenCalledWith({
    runDocker,
    image: input.image,
    version: input.version,
    npmVersion: "12.2.3",
  });
  expect(publishBuiltImage).toHaveBeenCalledWith({
    image: input.image,
    target: input.target,
    pushImage: input.pushImage,
    version: input.version,
    root: input.root,
    args: input.args,
    publishedRelease: input.publishedRelease,
    baseImage: input.baseImage,
    baseDigest: input.baseDigest,
    runDocker,
    deferLatest: input.deferLatest,
  });
});
