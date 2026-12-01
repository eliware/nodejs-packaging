import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: prepareManifestData } = await import("../../src/publish/manifest-data.mjs");

test("prepares manifest hashes, fields, and file listings", async () => {
  const root = "/virtual/release-manifest-data";
  const manifestPath = path.join(root, "metadata/release-manifest.json");
  await fs.mkdir(path.dirname(manifestPath), { recursive: true });
  await fs.writeFile(manifestPath, JSON.stringify({ signed: false }));
  const files = {
    hashFile: jest.fn(async (file) => (file.endsWith("catalog.json") ? "catalog" : "repo")),
    listFiles: jest.fn(async () => [{ path: "package.rpm" }]),
  };
  const result = await prepareManifestData({
    root,
    fields: { signed: true, publication_ready: true },
    files,
  });
  expect(result).toEqual({
    manifestPath,
    manifest: {
      signed: true,
      publication_ready: true,
      catalog_sha256: "catalog",
      repository_metadata_sha256: "repo",
      files: [{ path: "package.rpm" }],
    },
  });
});
