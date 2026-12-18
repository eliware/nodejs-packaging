import { expect, test } from "@jest/globals";
import createImageRecordData from "../../src/image/record-data.mjs";

test("builds image record data", () => {
  const result = createImageRecordData({
    target: { image: "ghcr.io/eliware/node" },
    pushImage: true,
    version: "26.13.1",
    publishedRelease: {
      source: { sha256: "source-hash" },
      package: { sha256: "rpm-hash" },
      generation_id: "generation-1",
    },
    baseImage: "quay.io/centos/centos:stream10",
    baseDigest: "quay.io/centos/centos@sha256:base",
    inspect: { Id: "local-id" },
    registryDigest: "sha256:registry",
  });
  expect(result).toMatchObject({
    repository: "ghcr.io/eliware/node",
    digest: "sha256:registry",
    published: true,
    local_image_id: "local-id",
    source_sha256: "source-hash",
    rpm_sha256: "rpm-hash",
  });
});

test("builds a local image record without registry data", () => {
  const result = createImageRecordData({
    target: { image: "ghcr.io/eliware/node" },
    pushImage: false,
    version: "26.13.1",
    publishedRelease: {
      source: { sha256: "source-hash" },
      package: { sha256: "rpm-hash" },
      generation_id: "generation-1",
    },
    baseImage: "centos:stream10",
    baseDigest: "sha256:base",
    inspect: { Id: "local-id" },
    registryDigest: null,
  });
  expect(result).toEqual(expect.objectContaining({ digest: null, published: false }));
});
