import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: buildImage } = await import("../../src/image/build-image.mjs");

test("builds the image with the local RPM and signing key in its context", async () => {
  const runDocker = jest.fn(async () => ({ status: 0 }));
  const context = "/virtual/context";
  const rpmData = Buffer.from("rpm");
  const publicKeyData = Buffer.from("public key");
  await fs.mkdir(context, { recursive: true });
  await buildImage({
    runDocker,
    root: "/virtual/project",
    version: "26.13.1",
    publishedRelease: { source: { sha256: "a".repeat(64) }, npm: { version: "12.2.3" } },
    rpmData,
    publicKeyData,
    generationId: "generation-1",
    image: "ghcr.io/eliware/nodejs:26.13.1",
    baseDigest: `quay.io/centos/centos@sha256:${"b".repeat(64)}`,
    context,
  });
  expect(await fs.readFile(path.join(context, "eliware-node26.rpm"))).toEqual(rpmData);
  expect(await fs.readFile(path.join(context, "RPM-GPG-KEY-ELIWARE-NODEJS"))).toEqual(
    publicKeyData,
  );
  expect(runDocker).toHaveBeenCalledWith(
    [
      "build",
      "--file",
      path.join("/virtual/project", "containers/centos10-node26.Dockerfile"),
      "--build-arg",
      "NODE_VERSION=26.13.1",
      "--build-arg",
      "NPM_VERSION=12.2.3",
      "--build-arg",
      `SOURCE_SHA256=${"a".repeat(64)}`,
      "--build-arg",
      `BASE_IMAGE_DIGEST=sha256:${"b".repeat(64)}`,
      "--build-arg",
      "REPOSITORY_GENERATION=generation-1",
      "--tag",
      "ghcr.io/eliware/nodejs:26.13.1",
      context,
    ],
    { stdio: "inherit" },
  );
});
