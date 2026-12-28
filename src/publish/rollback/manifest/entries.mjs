import validateManifestTarget from "./targets.mjs";
import validateManifestFileIntegrity from "./integrity-checks.mjs";

export default async function validateManifestEntries(root, entries, getLstat, hash) {
  for (const entry of entries) {
    const { file, info } = await validateManifestTarget(root, entry, getLstat);
    await validateManifestFileIntegrity(entry, file, info, hash);
  }
}
