import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import inspectManifestTarget from "../../../../src/publish/rollback/manifest/target-validation.mjs";

test("checks parent directories and returns a regular file status", async () => {
  const root = path.resolve("/virtual/generation");
  const info = { isDirectory: () => true, isSymbolicLink: () => false, isFile: () => true };
  const getLstat = jest.fn(async () => info);
  await expect(
    inspectManifestTarget(
      root,
      "metadata/catalog.json",
      path.join(root, "metadata/catalog.json"),
      getLstat,
    ),
  ).resolves.toBe(info);
  expect(getLstat).toHaveBeenNthCalledWith(1, root);
  expect(getLstat).toHaveBeenNthCalledWith(2, path.join(root, "metadata"));
  expect(getLstat).toHaveBeenNthCalledWith(3, path.join(root, "metadata/catalog.json"));
});

test("rejects symbolic link parents and non-file targets", async () => {
  const root = path.resolve("/virtual/generation");
  const unsafeParent = jest
    .fn(async () => ({ isDirectory: () => true, isSymbolicLink: () => true }))
    .mockResolvedValueOnce({ isDirectory: () => true, isSymbolicLink: () => false });
  await expect(
    inspectManifestTarget(root, "linked/file", path.join(root, "linked/file"), unsafeParent),
  ).rejects.toThrow("generation file has an unsafe parent directory");
  const unsafeRoot = jest.fn(async () => ({ isDirectory: () => true, isSymbolicLink: () => true }));
  await expect(
    inspectManifestTarget(root, "file", path.join(root, "file"), unsafeRoot),
  ).rejects.toThrow("generation root is not a safe directory");
  const nonFile = jest
    .fn(async () => ({ isDirectory: () => true, isSymbolicLink: () => false, isFile: () => false }))
    .mockResolvedValueOnce({ isDirectory: () => true, isSymbolicLink: () => false });
  await expect(
    inspectManifestTarget(root, "file", path.join(root, "file"), nonFile),
  ).rejects.toThrow("generation file is not a regular file");
});
