import path from "node:path";

export default async function inspectManifestTarget(root, relative, file, getLstat) {
  const rootInfo = await getLstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink())
    throw new Error("generation root is not a safe directory");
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
  return info;
}
