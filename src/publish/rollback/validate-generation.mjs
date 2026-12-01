import path from "node:path";
import { readFile } from "node:fs/promises";
import validateGenerationId from "./generation-id.mjs";
import validateManifestFiles from "./manifest-files.mjs";
import listFiles from "../../generate/list-files.mjs";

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
  if (
    active.metadata_version !== "0.1.0" ||
    active.schema !== 1 ||
    active.generation !== generation
  )
    throw new Error("generation metadata does not match its directory");
  const record = JSON.parse(await load(manifest, "utf8"));
  if (
    record.metadata_version !== "0.1.0" ||
    record.schema !== 1 ||
    record.generation_id !== generation ||
    record.signed !== true ||
    record.publication_ready !== true ||
    !Array.isArray(record.files)
  )
    throw new Error("generation manifest is not publication ready");
  const actualFiles = await (dependencies.listFiles || listFiles)(root);
  const excluded = new Set([
    "metadata/release-manifest.json",
    "metadata/release-manifest.json.asc",
    "metadata/repository-index.json",
  ]);
  const expectedFiles = actualFiles
    .filter((file) => !excluded.has(file.path))
    .sort((left, right) => left.path.localeCompare(right.path));
  const declaredFiles = [...record.files].sort((left, right) =>
    left.path.localeCompare(right.path),
  );
  if (
    new Set(declaredFiles.map((file) => file.path)).size !== declaredFiles.length ||
    JSON.stringify(declaredFiles) !== JSON.stringify(expectedFiles)
  )
    throw new Error("generation manifest does not list every generation file");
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
