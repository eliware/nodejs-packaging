import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import validateManifestTarget from "../../../../src/publish/rollback/manifest/targets.mjs";

test("validates manifest entry paths and filesystem targets", async () => {
  const root = "/virtual/generation";
  const hash = "a".repeat(64);
  const getLstat = jest.fn(async () => ({
    size: 4,
    isDirectory: () => true,
    isSymbolicLink: () => false,
    isFile: () => true,
  }));
  await expect(
    validateManifestTarget(root, { path: "nested/node.rpm", sha256: hash, size: 4 }, getLstat),
  ).resolves.toMatchObject({
    relative: "nested/node.rpm",
    file: path.resolve(root, "nested/node.rpm"),
    info: { size: 4 },
  });
});

test("rejects invalid entries and unsafe filesystem targets", async () => {
  await expect(
    validateManifestTarget(
      "/virtual/generation",
      { path: "../outside", sha256: "a".repeat(64) },
      jest.fn(),
    ),
  ).rejects.toThrow("generation manifest contains an invalid file entry");
  const getLstat = jest
    .fn(async () => ({ isDirectory: () => true, isSymbolicLink: () => false }))
    .mockResolvedValueOnce({ isDirectory: () => true, isSymbolicLink: () => false })
    .mockResolvedValueOnce({ isDirectory: () => true, isSymbolicLink: () => true });
  await expect(
    validateManifestTarget(
      "/virtual/generation",
      { path: "linked/node.rpm", sha256: "a".repeat(64) },
      getLstat,
    ),
  ).rejects.toThrow("generation file has an unsafe parent directory");
});
