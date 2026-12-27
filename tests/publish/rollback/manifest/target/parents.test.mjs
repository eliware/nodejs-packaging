import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import validateManifestParents from "../../../../../src/publish/rollback/manifest/target/parents.mjs";

test("checks every parent and accepts a path without parent components", async () => {
  const root = "/virtual/generation";
  const getLstat = jest.fn(async () => ({
    isDirectory: () => true,
    isSymbolicLink: () => false,
  }));
  await expect(
    validateManifestParents(root, "metadata/release.json", getLstat),
  ).resolves.toBeUndefined();
  expect(getLstat).toHaveBeenCalledWith(path.join(root, "metadata"));
  await expect(validateManifestParents(root, "release.json", getLstat)).resolves.toBeUndefined();
});

test.each([
  { isDirectory: () => false, isSymbolicLink: () => false },
  { isDirectory: () => true, isSymbolicLink: () => true },
])("rejects an unsafe parent directory", async (info) => {
  await expect(
    validateManifestParents("/virtual/generation", "metadata/release.json", async () => info),
  ).rejects.toThrow("generation file has an unsafe parent directory: metadata/release.json");
});
