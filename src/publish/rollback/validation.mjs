import path from "node:path";
import validateGenerationId from "./generation-id.mjs";
import validateGenerationIntegrity from "./validation/integrity.mjs";
import validateAndReadGenerationMetadata from "./validation/metadata.mjs";

export default async function validateGeneration(
  repositoryRoot,
  generation,
  load,
  dependencies = {},
) {
  validateGenerationId(generation);
  const root = path.join(repositoryRoot, ".generations", generation);
  const { manifest, manifestPath } = await validateAndReadGenerationMetadata(
    root,
    generation,
    load,
  );
  const signature = `${manifestPath}.asc`;
  await validateGenerationIntegrity(root, manifest, dependencies);
  return { root, manifest: manifestPath, signature };
}
