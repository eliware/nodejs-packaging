import path from "node:path";
import { readFile } from "node:fs/promises";

export default async function prepareManifestData({ root, fields, files, load = readFile }) {
  const manifestPath = path.join(root, "metadata/release-manifest.json");
  const manifest = JSON.parse(await load(manifestPath, "utf8"));
  Object.assign(manifest, fields);
  manifest.catalog_sha256 = await files.hashFile(path.join(root, "metadata/catalog.json"));
  manifest.repository_metadata_sha256 = await files.hashFile(
    path.join(root, "el10/x86_64/stable/repodata/repomd.xml"),
  );
  manifest.files = await files.listFiles(
    root,
    new Set([
      "metadata/release-manifest.json",
      "metadata/release-manifest.json.asc",
      "metadata/repository-index.json",
    ]),
  );
  return { manifestPath, manifest };
}
