import path from "node:path";

export default function resolveSafeManifestPath(root, relative) {
  const generationRoot = path.resolve(root);
  const file = path.resolve(generationRoot, relative);
  const withinRoot = path.relative(generationRoot, file);
  if (
    path.isAbsolute(relative) ||
    /^[a-z]:/i.test(relative) ||
    relative.includes("\\") ||
    relative.split("/").includes("..") ||
    withinRoot.startsWith(`..${path.sep}`) ||
    withinRoot === ".."
  )
    throw new Error("generation manifest contains an invalid file entry");
  return file;
}
