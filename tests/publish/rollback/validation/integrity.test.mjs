import { expect, jest, test } from "@jest/globals";
import validateGenerationIntegrity from "../../../../src/publish/rollback/validation/integrity.mjs";

test("checks the declared inventory and all generation file hashes", async () => {
  const validateInventory = jest.fn();
  const validateFiles = jest.fn();
  const dependencies = { validateInventory, validateFiles };
  const root = "/virtual/generation";
  const manifest = {
    files: [{ path: "node.rpm", sha256: "a".repeat(64) }],
    catalog_sha256: "b".repeat(64),
    repository_metadata_sha256: "c".repeat(64),
  };
  await validateGenerationIntegrity(root, manifest, dependencies);
  expect(validateInventory).toHaveBeenCalledWith(root, manifest.files, dependencies);
  expect(validateFiles).toHaveBeenCalledWith(
    root,
    [
      ...manifest.files,
      { path: "metadata/catalog.json", sha256: manifest.catalog_sha256 },
      {
        path: "el10/x86_64/stable/repodata/repomd.xml",
        sha256: manifest.repository_metadata_sha256,
      },
    ],
    dependencies,
  );
});

test("uses the filesystem validators by default", async () => {
  await expect(
    validateGenerationIntegrity("/path-that-does-not-exist", { files: [] }),
  ).rejects.toThrow();
});
