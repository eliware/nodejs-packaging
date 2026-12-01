import { mkdir } from "node:fs/promises";
import path from "node:path";

export default async function writeImageProvenance({
  stage,
  image,
  imageRecord,
  generationId,
  generated,
  files,
}) {
  const provenancePath = imageRecord.provenance_path;
  const file = path.join(stage, provenancePath);
  await mkdir(path.dirname(file), { recursive: true });
  await files.writeJson(file, {
    metadata_version: "0.1.0",
    schema: 1,
    generation_id: generationId,
    node_version: image.source_release,
    image: imageRecord,
    local_image_id: image.local_image_id,
    source_sha256: image.source_sha256,
    build: { base_image: image.base_image, base_image_digest: image.base_image_digest },
    validation_path: "metadata/validation/image.json",
    generated,
  });
  return file;
}
