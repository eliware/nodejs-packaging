import { expect, jest, test } from "@jest/globals";

const getBaseImageDigest = jest.fn(async () => "image@sha256:abc");
jest.unstable_mockModule("../../../src/image/base-image.mjs", () => ({
  default: getBaseImageDigest,
}));
const { default: resolveImageBuildBase } =
  await import("../../../src/image/build-support/base.mjs");

test("resolves the pinned CentOS base image", async () => {
  await expect(resolveImageBuildBase()).resolves.toEqual({
    baseImage: "quay.io/centos/centos:stream10",
    baseDigest: "image@sha256:abc",
  });
});

test("rejects a changed base image digest", async () => {
  await expect(resolveImageBuildBase("image@sha256:old")).rejects.toThrow("changed during");
});
