import getBaseImageDigest from "../../image/base-image.mjs";
import waitForPublishedRelease from "./release-wait.mjs";
import getJson from "./repository/http.mjs";

export default function conductorRepository({
  repositoryUrl,
  baseImage,
  runCommand,
  runCommandCapture,
}) {
  const fetchJson = (url) => getJson(url);
  return {
    getJson: fetchJson,
    getBaseImageDigest: () => getBaseImageDigest({ baseImage, runCommand, runCommandCapture }),
    waitForPublishedRelease: (version, npmVersion) =>
      waitForPublishedRelease({ repositoryUrl, getJson: fetchJson }, version, npmVersion),
  };
}
