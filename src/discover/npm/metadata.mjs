import validateNpmArchive from "./archive.mjs";
import validateNpmVersion from "./version.mjs";

export default function validateNpmMetadata(requestedVersion, metadata) {
  const version = validateNpmVersion(requestedVersion, metadata.version);
  const archive = validateNpmArchive(metadata.dist);
  return {
    version,
    file: `npm-${version}.tgz`,
    ...archive,
  };
}
