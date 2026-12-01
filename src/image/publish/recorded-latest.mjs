import { readFile } from "node:fs/promises";
import path from "node:path";
import publishLatestImage from "./latest.mjs";

export default async function publishRecordedLatest({
  root,
  version,
  repository,
  load = readFile,
  publishLatest = publishLatestImage,
}) {
  const imageRecord = JSON.parse(
    await load(path.join(root, "artifacts/images", version, "image.json"), "utf8"),
  );
  if (imageRecord.published !== true || !imageRecord.digest)
    throw new Error("image record does not contain a successful publication");
  return publishLatest(`${repository}:${version}`, repository, imageRecord.digest);
}
