import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function validateAndReadGenerationMetadata(root, generation, load = readFile) {
  const active = JSON.parse(await load(path.join(root, "metadata/active-generation.json"), "utf8"));
  const manifestPath = path.join(root, "metadata/release-manifest.json");
  const manifest = JSON.parse(await load(manifestPath, "utf8"));
  if (
    active.metadata_version !== "0.1.0" ||
    active.schema !== 1 ||
    active.generation !== generation
  )
    throw new Error("generation metadata does not match its directory");
  if (
    manifest.metadata_version !== "0.1.0" ||
    manifest.schema !== 1 ||
    manifest.generation_id !== generation ||
    manifest.signed !== true ||
    manifest.publication_ready !== true ||
    !Array.isArray(manifest.files)
  )
    throw new Error("generation manifest is not publication ready");
  return { active, manifest, manifestPath };
}
