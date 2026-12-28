import resolveGenerationRoot from "./validation/input.mjs";
import validateGenerationIntegrity from "./validation/integrity.mjs";
import validateAndReadGenerationMetadata from "./validation/metadata.mjs";

export default async function validateGeneration(
  repositoryRoot,
  generation,
  load,
  dependencies = {},
) {
  const root = resolveGenerationRoot(repositoryRoot, generation);
  const { manifest, manifestPath } = await validateAndReadGenerationMetadata(
    root,
    generation,
    load,
  );
  const signature = `${manifestPath}.asc`;
  await validateGenerationIntegrity(root, manifest, dependencies);
  return { root, manifest: manifestPath, signature };
}
