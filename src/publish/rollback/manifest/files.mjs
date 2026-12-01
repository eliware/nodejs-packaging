import path from "node:path";
import { lstat } from "node:fs/promises";
import hashFile from "../../files/hash.mjs";
import validateManifestEntry from "./entry.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  for (const entry of files) {
    const { relative, file, parentParts } = validateManifestEntry(root, entry);
    let parent = root;
    for (const part of parentParts) {
      parent = path.join(parent, part);
      const parentInfo = await getLstat(parent);
      if (!parentInfo.isDirectory() || parentInfo.isSymbolicLink())
        throw new Error(`generation file has an unsafe parent directory: ${relative}`);
    }
    const info = await getLstat(file);
    if (!info.isFile()) throw new Error(`generation file is not a regular file: ${relative}`);
    if (
      (await hash(file)) !== entry.sha256 ||
      (entry.size !== undefined && info.size !== entry.size)
    )
      throw new Error(`generation file integrity check failed: ${relative}`);
  }
}
