import prepareManifestData from "../manifest-data.mjs";
import { readFile } from "node:fs/promises";

export default async function prepareImageManifest({
  stage,
  generationId,
  generated,
  files,
  load = readFile,
}) {
  return prepareManifestData({
    root: stage,
    fields: { generation_id: generationId, generated },
    files,
    load,
  });
}
