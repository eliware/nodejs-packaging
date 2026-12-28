import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

export default async function updateLatestCard(imagePath, repositoryRoot, dependencies = {}) {
  const makeDirectory = dependencies.mkdir || mkdir;
  const copy = dependencies.copyFile || copyFile;
  const metadataRoot = path.join(repositoryRoot, "metadata");
  await makeDirectory(metadataRoot, { recursive: true });
  await copy(imagePath, path.join(metadataRoot, "latest-release-card.png"));
}
