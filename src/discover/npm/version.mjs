export default function validateNpmVersion(requestedVersion, version) {
  if (requestedVersion !== "latest" && version !== requestedVersion)
    throw new Error(`npm registry returned ${version} for requested version ${requestedVersion}`);
  const versionMatch = /^(\d+)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version || "");
  if (!versionMatch || Number(versionMatch[1]) < 12)
    throw new Error(`latest npm version must be 12.0.0 or later, received ${version || "none"}`);
  return version;
}
