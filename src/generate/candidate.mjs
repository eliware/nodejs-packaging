import { cp, mkdir, mkdtemp, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import pathExists from "./existence.mjs";
import generateFilesModule from "./files.mjs";
import writeReleaseRecords from "./records.mjs";
import createRepositoryMetadata from "./repository-metadata.mjs";
import finalizeCandidate from "./candidate/finalize.mjs";

const { hashFile } = generateFilesModule();
export default async function generateCandidate({
  root,
  version,
  generationId,
  outputRoot,
  rpmPath,
  rpmRecord,
  sourceInput,
  now,
}) {
  if (await pathExists(outputRoot))
    throw new Error(`candidate output already exists: ${outputRoot}`);
  await mkdir(path.dirname(outputRoot), { recursive: true });
  const stage = await mkdtemp(path.join(path.dirname(outputRoot), ".nodejs26-repository-"));
  const candidate = path.join(stage, "generation");
  const rpmRelativePath = path.posix.join(
    "el10/x86_64/stable",
    path.posix.basename(rpmRecord.path),
  );
  const rpmTarget = path.join(candidate, rpmRelativePath);
  await mkdir(path.dirname(rpmTarget), { recursive: true });
  await cp(rpmPath, rpmTarget);
  await cp(path.join(root, "templates/nodejs26.repo"), path.join(candidate, "nodejs26.repo"));
  const rpmInfo = await stat(rpmTarget);
  const rpmSha256 = await hashFile(rpmTarget);
  const rpmRecordUpdated = {
    ...rpmRecord,
    path: rpmRelativePath,
    sha256: rpmSha256,
    size: rpmInfo.size,
  };

  try {
    const rpmDirectory = path.dirname(rpmTarget);
    createRepositoryMetadata(rpmDirectory);

    await writeReleaseRecords({
      candidate,
      root,
      version,
      generationId,
      rpmRecordUpdated,
      sourceInput,
      now,
    });
    await finalizeCandidate({
      candidate,
      rpmDirectory,
      rpmSha256,
      rpmRecord,
      generationId,
      generated: now,
    });
    await rename(candidate, outputRoot);
    return { output: outputRoot, generation_id: generationId, rpm: rpmRecordUpdated };
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
