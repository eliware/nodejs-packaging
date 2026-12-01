import createImageRecordData from "./record-data.mjs";
import resolveImageOutputPath from "./output-path.mjs";

export default function inspectPublishedImage(input) {
  const inspect = JSON.parse(
    input.runDocker(["image", "inspect", input.image], { encoding: "utf8" }).stdout,
  )[0];
  const { runDocker: _runDocker, image: _image, ...recordInput } = input;
  const { root, args, ...imageRecordInput } = recordInput;
  return {
    record: createImageRecordData({ ...imageRecordInput, inspect }),
    resultDir: resolveImageOutputPath(args, root, recordInput.version),
  };
}
