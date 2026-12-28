import { lstat } from "node:fs/promises";
import hashFile from "../../files/hash.mjs";
import validateManifestEntries from "./entries.mjs";

export default async function validateManifestFiles(root, files, dependencies = {}) {
  const hash = dependencies.hashFile || hashFile;
  const getLstat = dependencies.lstat || lstat;
  await validateManifestEntries(root, files, getLstat, hash);
}
