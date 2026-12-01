import path from "node:path";
import { readFile } from "node:fs/promises";
import validateGenerationId from "./generation-id.mjs";
import validateGenerationMetadata from "./metadata.mjs";
import validateGenerationIntegrity from "./integrity.mjs";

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
  await validateGenerationIntegrity(root, record, dependencies);
  return { root, manifest, signature };
}
