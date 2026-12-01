import path from "node:path";
import { lstat } from "node:fs/promises";
import hashFile from "../files/hash.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  for (const entry of files) {
    const relative = entry?.path;
    if (
      !entry ||
      typeof relative !== "string" ||
      relative.length === 0 ||
      typeof entry.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(entry.sha256) ||
      (entry.size !== undefined && (!Number.isInteger(entry.size) || entry.size < 0))
    )
      throw new Error("generation manifest contains an invalid file entry");
    const file = path.resolve(root, relative);
    if (
      path.isAbsolute(relative) ||
      path.win32.isAbsolute(relative) ||
      relative.split(/[\\/]/).includes("..") ||
      path.relative(root, file).startsWith(`..${path.sep}`) ||
      path.relative(root, file) === ".."
    )
      throw new Error("generation manifest contains an invalid file entry");
    const parentParts = relative.split(/[\\/]/).slice(0, -1);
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
