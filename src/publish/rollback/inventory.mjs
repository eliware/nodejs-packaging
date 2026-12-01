import listFiles from "../../generate/list-files.mjs";

export default async function validateManifestInventory(root, declaredFiles, dependencies = {}) {
  const actualFiles = await (dependencies.listFiles || listFiles)(root);
  const excluded = new Set([
    "metadata/release-manifest.json",
    "metadata/release-manifest.json.asc",
    "metadata/repository-index.json",
  ]);
  const expectedFiles = actualFiles
    .filter((file) => !excluded.has(file.path))
    .sort((left, right) => left.path.localeCompare(right.path));
  const sortedDeclaredFiles = [...declaredFiles].sort((left, right) =>
    left.path.localeCompare(right.path),
  );
  if (
    new Set(sortedDeclaredFiles.map((file) => file.path)).size !== sortedDeclaredFiles.length ||
    JSON.stringify(sortedDeclaredFiles) !== JSON.stringify(expectedFiles)
  )
    throw new Error("generation manifest does not list every generation file");
}
