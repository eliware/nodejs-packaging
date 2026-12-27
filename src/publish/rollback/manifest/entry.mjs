import resolveSafeManifestPath from "./path.mjs";
import validateManifestEntryFields from "./entry-fields.mjs";

export default function validateManifestEntry(root, entry) {
  const relative = validateManifestEntryFields(entry);
  const file = resolveSafeManifestPath(root, relative);
  return { relative, file };
}
