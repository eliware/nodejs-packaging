import path from "node:path";
import validateGenerationId from "./generation-id.mjs";
import validateGenerationMetadata from "./metadata/validation.mjs";
import validateGenerationIntegrity from "./integrity-validation.mjs";
import readGenerationMetadata from "./metadata/reader.mjs";

export default async function validateGeneration(
  repositoryRoot,
  generation,
  load,
  dependencies = {},
) {
  validateGenerationId(generation);
  const root = path.join(repositoryRoot, ".generations", generation);
  const { active, manifest, manifestPath } = await readGenerationMetadata(root, load);
  const signature = `${manifestPath}.asc`;
  validateGenerationMetadata(active, manifest, generation);
  await validateGenerationIntegrity(root, manifest, dependencies);
  return { root, manifest: manifestPath, signature };
}
