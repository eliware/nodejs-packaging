import path from "node:path";
import copyRootFiles from "./root-files.mjs";
import createActivationSnapshot from "./activation/snapshot.mjs";

export default async function activateGeneration({
  repositoryRoot,
  generationRoot,
  files,
  rootFiles = [],
  inspectPointer,
}) {
  const metadataRoot = path.join(repositoryRoot, "metadata");
  const pointers = [
    [
      path.join(repositoryRoot, "el10/x86_64/stable"),
      path.join(generationRoot, "el10/x86_64/stable"),
    ],
    ...["provenance", "releases", "validation"].map((name) => [
      path.join(metadataRoot, name),
      path.join(generationRoot, "metadata", name),
    ]),
  ];
  const metadataFiles = [
    "catalog.json",
    "repository-index.json",
    "release-manifest.json",
    "release-manifest.json.asc",
    "active-generation.json",
  ].map((name) => path.join(metadataRoot, name));
  const destinations = [
    ...pointers.map(([pointer]) => pointer),
    ...rootFiles.map(({ destination }) => path.join(repositoryRoot, destination)),
    ...metadataFiles,
  ];
  const snapshot = await createActivationSnapshot(destinations, inspectPointer);
  try {
    for (const [pointer, target] of pointers) await files.replacePointer(pointer, target);
    await copyRootFiles({ repositoryRoot, generationRoot, rootFiles });
    for (const name of [
      "catalog.json",
      "repository-index.json",
      "release-manifest.json",
      "release-manifest.json.asc",
      "active-generation.json",
    ])
      await files.atomicCopy(
        path.join(generationRoot, "metadata", name),
        path.join(metadataRoot, name),
      );
  } catch (error) {
    const rollbackErrors = await snapshot.restore(files);
    if (rollbackErrors.length)
      throw new AggregateError([error, ...rollbackErrors], "generation activation rollback failed");
    throw error;
  }
  await snapshot.cleanup();
}
