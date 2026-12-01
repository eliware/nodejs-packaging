import { lstat } from "node:fs/promises";
import hashFile from "../../files/hash.mjs";
import validateManifestTarget from "./targets.mjs";
import validateManifestFileIntegrity from "./integrity-checks.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  for (const entry of files) {
    const { file, info } = await validateManifestTarget(root, entry, getLstat);
    await validateManifestFileIntegrity(entry, file, info, hash);
  }
}
