function parseReleaseVersion(version) {
  const match = /^v(26)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
  if (!match) return null;
  return match.slice(1).map(Number);
}

function compareReleaseVersions(left, right) {
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) return left[index] - right[index];
  }
  return 0;
}

export default function versionTools() {
  return { parseReleaseVersion, compareReleaseVersions };
}
