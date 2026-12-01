import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function writeImageCatalog({ stage, record, generationId, generated, files }) {
  const catalogPath = path.join(stage, "metadata/catalog.json");
  const catalog = JSON.parse(await readFile(catalogPath, "utf8"));
  const release = catalog.stable.latest;
  const {
    image: imageRecord,
    source_release: sourceRelease,
    local_image_id: localImageId,
  } = record;
  release.image = imageRecord;
  release.generation_id = generationId;
  release.generated = generated;
  catalog.stable.items = catalog.stable.items.map((item) =>
    item.node_version === sourceRelease
      ? { ...item, image: imageRecord, generation_id: generationId, generated }
      : item,
  );
  const imageHistory = Array.isArray(catalog.images) ? catalog.images : [];
  catalog.images = [
    ...imageHistory.filter((item) => item.node_version !== sourceRelease),
    {
      ...imageRecord,
      node_version: sourceRelease,
      local_image_id: localImageId,
      generated,
    },
  ];
  catalog.active_generation = generationId;
  catalog.generated = generated;
  await files.writeJson(catalogPath, catalog);
  await files.writeJson(path.join(stage, "metadata/releases/nodejs26.json"), release);
  return catalogPath;
}
