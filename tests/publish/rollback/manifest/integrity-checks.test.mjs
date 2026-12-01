import { expect, jest, test } from "@jest/globals";
import validateManifestFileIntegrity from "../../../../src/publish/rollback/manifest/integrity-checks.mjs";

test("checks manifest file hashes and sizes", async () => {
  const hash = jest.fn(async () => "a".repeat(64));
  await expect(
    validateManifestFileIntegrity(
      { path: "node.rpm", sha256: "a".repeat(64), size: 4 },
      "/generation/node.rpm",
      { size: 4 },
      hash,
    ),
  ).resolves.toBeUndefined();
  expect(hash).toHaveBeenCalledWith("/generation/node.rpm");
  await expect(
    validateManifestFileIntegrity(
      { path: "node.rpm", sha256: "b".repeat(64) },
      "/generation/node.rpm",
      { size: 4 },
      hash,
    ),
  ).rejects.toThrow("generation file integrity check failed: node.rpm");
  await expect(
    validateManifestFileIntegrity(
      { path: "node.rpm", sha256: "a".repeat(64), size: 5 },
      "/generation/node.rpm",
      { size: 4 },
      hash,
    ),
  ).rejects.toThrow("generation file integrity check failed: node.rpm");
});
