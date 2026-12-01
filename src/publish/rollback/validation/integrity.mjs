import validateManifestFiles from "../manifest/files.mjs";
import validateManifestInventory from "../inventory.mjs";

export default async function validateGenerationIntegrity(root, manifest, dependencies = {}) {
  const validateInventory = dependencies.validateInventory || validateManifestInventory;
  const validateFiles = dependencies.validateFiles || validateManifestFiles;
  await validateInventory(root, manifest.files, dependencies);
  await validateFiles(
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
}
