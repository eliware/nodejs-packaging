import validateManifestEntry from "./entry.mjs";
import inspectManifestTarget from "./target-validation.mjs";

export default async function validateManifestTarget(root, entry, getLstat) {
  const { relative, file } = validateManifestEntry(root, entry);
  const info = await inspectManifestTarget(root, relative, file, getLstat);
  return { relative, file, info };
}
