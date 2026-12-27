import createImageRecordData from "../record-data.mjs";
import writeImageRecord from "../record.mjs";
import resolveImageOutputPath from "../output-path.mjs";

export default async function saveBuildkitRecord(input, dependencies = {}) {
  const createRecord = dependencies.createRecord || createImageRecordData;
  const save = dependencies.save || writeImageRecord;
  const resolveOutputPath = dependencies.resolveOutputPath || resolveImageOutputPath;
  const {
    args,
    root,
    version,
    target,
    pushImage,
    publishedRelease,
    baseImage,
    baseDigest,
    configDigest,
    registryDigest,
  } = input;
  const record = createRecord({
    target,
    pushImage,
    version,
    publishedRelease,
    baseImage,
    baseDigest,
    inspect: { Id: configDigest },
    registryDigest,
  });
  await save(resolveOutputPath(args, root, version), record);
  return record;
}
