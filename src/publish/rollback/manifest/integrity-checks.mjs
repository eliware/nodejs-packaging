export default async function validateManifestFileIntegrity(entry, file, info, hash) {
  if ((await hash(file)) !== entry.sha256 || (entry.size !== undefined && info.size !== entry.size))
    throw new Error(`generation file integrity check failed: ${entry.path}`);
}
