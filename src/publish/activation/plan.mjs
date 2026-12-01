import path from "node:path";

export default function createActivationPlan({ repositoryRoot, generationRoot, rootFiles = [] }) {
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
  ];
  const destinations = [
    ...pointers.map(([pointer]) => pointer),
    ...rootFiles.map(({ destination }) => path.join(repositoryRoot, destination)),
    ...metadataFiles.map((name) => path.join(metadataRoot, name)),
  ];
  return { pointers, metadataFiles, destinations };
}
