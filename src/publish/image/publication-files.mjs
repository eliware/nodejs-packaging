import path from "node:path";
import { readFile } from "node:fs/promises";

export default async function loadImagePublicationFiles({
  recordPath,
  repositoryRoot,
  load = readFile,
}) {
  const [recordText, activeText, catalogText] = await Promise.all([
    load(recordPath, "utf8"),
    load(path.join(repositoryRoot, "metadata/active-generation.json"), "utf8"),
    load(path.join(repositoryRoot, "metadata/catalog.json"), "utf8"),
  ]);
  return {
    record: JSON.parse(recordText),
    active: JSON.parse(activeText),
    catalog: JSON.parse(catalogText),
  };
}
