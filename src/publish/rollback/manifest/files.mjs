import { lstat } from "node:fs/promises";
import hashFile from "../../files/hash.mjs";
import validateManifestEntry from "./entry.mjs";
import inspectManifestTarget from "./target-validation.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  for (const entry of files) {
    const { relative, file } = validateManifestEntry(root, entry);
    const info = await inspectManifestTarget(root, relative, file, getLstat);
    if (
      (await hash(file)) !== entry.sha256 ||
      (entry.size !== undefined && info.size !== entry.size)
    )
      throw new Error(`generation file integrity check failed: ${relative}`);
  }
}
