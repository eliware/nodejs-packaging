import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function readGenerationMetadata(root, load = readFile) {
  const active = JSON.parse(await load(path.join(root, "metadata/active-generation.json"), "utf8"));
  const manifestPath = path.join(root, "metadata/release-manifest.json");
  const manifest = JSON.parse(await load(manifestPath, "utf8"));
  return { active, manifest, manifestPath };
}
