import getBaseImageDigest from "../../image/base-image.mjs";
import waitForPublishedRelease from "./release/wait.mjs";

export default function conductorRepository({
  repositoryRoot,
  baseImage,
  runCommand,
  runCommandCapture,
}) {
  return {
    getBaseImageDigest: () => getBaseImageDigest({ baseImage, runCommand, runCommandCapture }),
    waitForPublishedRelease: (version, npmVersion) =>
      waitForPublishedRelease({ repositoryRoot }, version, npmVersion),
  };
}
