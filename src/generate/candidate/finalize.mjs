import { writeFile } from "node:fs/promises";
import path from "node:path";
import generateFilesModule from "../files.mjs";
import listFiles from "../list-files.mjs";
import writeRepositoryIndex from "../write-index.mjs";

const { hashFile } = generateFilesModule();

export default async function finalizeCandidate({
  candidate,
  rpmDirectory,
  rpmSha256,
  rpmRecord,
  generationId,
  generated,
}) {
  await writeFile(path.join(rpmDirectory, "SHA256SUMS"), `${rpmSha256}  ${rpmRecord.path}\n`);
  const manifest = {
    metadata_version: "0.1.0",
    schema: 1,
    generation_id: generationId,
    generated: generated.toISOString(),
    signed: false,
    publication_ready: false,
    catalog_sha256: await hashFile(path.join(candidate, "metadata/catalog.json")),
    repository_metadata_sha256: await hashFile(path.join(rpmDirectory, "repodata/repomd.xml")),
    files: await listFiles(candidate),
  };
  await writeFile(
    path.join(candidate, "metadata/release-manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  await writeRepositoryIndex({ directory: candidate, generated: generated.toISOString() });
}
