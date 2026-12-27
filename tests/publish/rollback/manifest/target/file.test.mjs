import { expect, jest, test } from "@jest/globals";
import validateManifestFile from "../../../../../src/publish/rollback/manifest/target/file.mjs";

test("returns information for a regular file", async () => {
  const info = { isFile: () => true };
  const getLstat = jest.fn(async () => info);
  await expect(
    validateManifestFile("/virtual/generation/file.rpm", "file.rpm", getLstat),
  ).resolves.toBe(info);
});

test("rejects a non-file target", async () => {
  await expect(
    validateManifestFile("/virtual/generation/file.rpm", "file.rpm", async () => ({
      isFile: () => false,
    })),
  ).rejects.toThrow("generation file is not a regular file: file.rpm");
});
