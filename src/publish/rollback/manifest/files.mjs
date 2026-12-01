import { lstat } from "node:fs/promises";
import hashFile from "../../files/hash.mjs";
import validateManifestEntry from "./entry.mjs";
import inspectManifestTarget from "./target-validation.mjs";
import validateManifestFileIntegrity from "./integrity.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  for (const entry of files) {
    const { relative, file } = validateManifestEntry(root, entry);
    const info = await inspectManifestTarget(root, relative, file, getLstat);
    await validateManifestFileIntegrity(entry, file, info, hash);
  }
}
