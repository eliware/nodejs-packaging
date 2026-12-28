import path from "node:path";
import validateGenerationId from "../generation-id.mjs";

export default function resolveGenerationRoot(repositoryRoot, generation) {
  validateGenerationId(generation);
  return path.join(repositoryRoot, ".generations", generation);
}
