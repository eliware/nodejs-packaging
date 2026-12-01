import path from "node:path";

export default function resolveSafeManifestPath(root, relative) {
  const file = path.resolve(root, relative);
  if (
    path.isAbsolute(relative) ||
    path.win32.isAbsolute(relative) ||
    relative.split(/[\\/]/).includes("..") ||
    path.relative(root, file).startsWith(`..${path.sep}`) ||
    path.relative(root, file) === ".."
  )
    throw new Error("generation manifest contains an invalid file entry");
  return file;
}
