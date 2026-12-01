import resolveSafeManifestPath from "./path.mjs";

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
  const file = resolveSafeManifestPath(root, relative);
  return { relative, file };
}
