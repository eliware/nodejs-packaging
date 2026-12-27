import path from "node:path";

export default async function validateManifestParents(root, relative, getLstat) {
  const parentParts = relative.split(/[\\/]/).slice(0, -1);
  let parent = root;
  for (const part of parentParts) {
    parent = path.join(parent, part);
    const info = await getLstat(parent);
    if (!info.isDirectory() || info.isSymbolicLink())
      throw new Error(`generation file has an unsafe parent directory: ${relative}`);
  }
}
