import path from "node:path";
import validateImageRecord from "./validation.mjs";
import loadImagePublicationSettings from "./settings.mjs";
import loadImagePublicationFiles from "./publication-files.mjs";

export default async function loadImagePublicationInput(argv, env = process.env) {
  const { recordPath, repositoryRoot, keyFingerprint, gpgHome } = loadImagePublicationSettings(
    argv,
    env,
  );
  const {
    record,
    active: oldActive,
    catalog,
  } = await loadImagePublicationFiles({
    recordPath,
    repositoryRoot,
  });
  const image = validateImageRecord(record);
  const oldRoot = path.join(repositoryRoot, ".generations", oldActive.generation);
  if (catalog.stable?.latest?.node_version !== image.source_release)
    throw new Error("image release does not match the published stable RPM");
  return { repositoryRoot, recordPath, keyFingerprint, gpgHome, image, oldRoot };
}
