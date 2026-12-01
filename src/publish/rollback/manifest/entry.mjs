import path from "node:path";

export default function validateManifestEntry(root, entry) {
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
  return { relative, file, parentParts: relative.split(/[\\/]/).slice(0, -1) };
}
