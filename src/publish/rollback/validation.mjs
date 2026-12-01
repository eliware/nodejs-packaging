import path from "node:path";
import { readFile } from "node:fs/promises";
import validateGenerationId from "./generation-id.mjs";
import validateManifestFiles from "./manifest-files.mjs";
import validateManifestInventory from "./inventory.mjs";
import validateGenerationMetadata from "./metadata.mjs";

export default async function validateGeneration(
  repositoryRoot,
  generation,
  load = readFile,
  dependencies = {},
) {
  validateGenerationId(generation);
  const root = path.join(repositoryRoot, ".generations", generation);
  const manifest = path.join(root, "metadata/release-manifest.json");
  const signature = `${manifest}.asc`;
  const active = JSON.parse(await load(path.join(root, "metadata/active-generation.json"), "utf8"));
  const record = JSON.parse(await load(manifest, "utf8"));
  validateGenerationMetadata(active, record, generation);
  await validateManifestInventory(root, record.files, dependencies);
  await validateManifestFiles(
    root,
    [
      ...record.files,
      { path: "metadata/catalog.json", sha256: record.catalog_sha256 },
      {
        path: "el10/x86_64/stable/repodata/repomd.xml",
        sha256: record.repository_metadata_sha256,
      },
    ],
    dependencies,
  );
  return { root, manifest, signature };
}
