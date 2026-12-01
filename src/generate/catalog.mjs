import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export default async function writeCatalogMetadata({
  candidate,
  root,
  generationId,
  generated,
  releaseRecord,
}) {
  const catalog = JSON.parse(
    await readFile(path.join(root, "templates/catalog.seed.json"), "utf8"),
  );
  catalog.generated = generated;
  catalog.active_generation = generationId;
  catalog.stable = releaseRecord
    ? { available: true, latest: releaseRecord, items: [releaseRecord] }
    : { available: false, latest: null, items: [] };
  await mkdir(path.join(candidate, "metadata"), { recursive: true });
  await writeFile(
    path.join(candidate, "metadata/catalog.json"),
    `${JSON.stringify(catalog, null, 2)}\n`,
  );
}
