import path from "node:path";
import validateImageRecord from "./record/validation.mjs";
import loadImagePublicationSettings from "./settings.mjs";
import loadImagePublicationFiles from "./publication-files.mjs";
import validateImageReleaseMatch from "./release-match.mjs";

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
  validateImageReleaseMatch(image, catalog);
  return { repositoryRoot, recordPath, keyFingerprint, gpgHome, image, oldRoot };
}
