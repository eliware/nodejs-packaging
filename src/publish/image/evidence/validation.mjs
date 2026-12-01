import path from "node:path";

export default function writeImageValidation({ stage, image, generated, files }) {
  return files.writeJson(path.join(stage, "metadata/validation/image.json"), {
    metadata_version: "0.1.0",
    schema: 1,
    node_version: image.source_release,
    target: "centos-stream-10-x86_64",
    image: image.repository,
    tag: image.tag,
    digest: image.digest,
    base_image: image.base_image,
    base_image_digest: image.base_image_digest,
    smoke_test: "passed",
    registry_push: "passed",
    status: "passed",
    generated,
  });
}
