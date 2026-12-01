import { expect, jest, test } from "@jest/globals";

const listFiles = jest.fn();
jest.unstable_mockModule("../../../src/generate/list-files.mjs", () => ({ default: listFiles }));
const { default: validateManifestInventory } =
  await import("../../../src/publish/rollback/inventory.mjs");

const root = "/virtual/generation";
const packageFile = { path: "el10/node.rpm", sha256: "a".repeat(64), size: 4 };
const catalogFile = { path: "metadata/catalog.json", sha256: "b".repeat(64), size: 5 };

function dependencies(files) {
  return { listFiles: jest.fn(async () => files) };
}

test("matches the full manifest inventory independent of file order", async () => {
  const inventory = dependencies([catalogFile, packageFile]);
  await expect(
    validateManifestInventory(root, [packageFile, catalogFile], inventory),
  ).resolves.toBeUndefined();
  expect(inventory.listFiles).toHaveBeenCalledWith(root);
});

test("uses the default file lister when no dependency is supplied", async () => {
  listFiles.mockResolvedValue([packageFile, catalogFile]);
  await expect(
    validateManifestInventory(root, [packageFile, catalogFile]),
  ).resolves.toBeUndefined();
  expect(listFiles).toHaveBeenCalledWith(root);
});

test("rejects omitted and duplicate manifest files", async () => {
  const inventory = dependencies([packageFile, catalogFile]);
  await expect(validateManifestInventory(root, [packageFile], inventory)).rejects.toThrow(
    "generation manifest does not list every generation file",
  );
  await expect(
    validateManifestInventory(root, [packageFile, packageFile], inventory),
  ).rejects.toThrow("generation manifest does not list every generation file");
});

test("ignores generated manifest and repository index files", async () => {
  const inventory = dependencies([
    packageFile,
    catalogFile,
    { path: "metadata/release-manifest.json" },
    { path: "metadata/release-manifest.json.asc" },
    { path: "metadata/repository-index.json" },
  ]);
  await expect(
    validateManifestInventory(root, [packageFile, catalogFile], inventory),
  ).resolves.toBeUndefined();
});
