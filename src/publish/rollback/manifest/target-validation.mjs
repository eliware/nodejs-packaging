import validateGenerationRoot from "./target/root.mjs";
import validateManifestParents from "./target/parents.mjs";
import validateManifestFile from "./target/file.mjs";

export default async function inspectManifestTarget(root, relative, file, getLstat) {
  await validateGenerationRoot(root, getLstat);
  await validateManifestParents(root, relative, getLstat);
  return validateManifestFile(file, relative, getLstat);
}
