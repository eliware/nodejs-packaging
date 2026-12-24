import versionTools from "./version.mjs";
import createReleaseRecord from "./release/record.mjs";

const { compareReleaseVersions, parseReleaseVersion } = versionTools();

export default function selectNodeRelease(releases, requestedVersion = null) {
  const latest = releases
    .map((release) => ({ release, version: parseReleaseVersion(release?.version) }))
    .filter(
      ({ release, version }) =>
        version &&
        release.files?.includes("linux-x64") &&
        (!requestedVersion || release.version === `v${requestedVersion}`),
    )
    .sort((left, right) => compareReleaseVersions(right.version, left.version))[0];

  if (!latest)
    throw new Error(
      requestedVersion
        ? `Node.js release index has no stable Node.js ${requestedVersion} x64 release`
        : "Node.js release index has no stable Node.js 26 x64 release",
    );

  return createReleaseRecord(latest.release);
}
