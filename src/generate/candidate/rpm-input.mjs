import { cp, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import generateFilesModule from "../files.mjs";
import createRepositoryMetadata from "../repository-metadata.mjs";

const { hashFile } = generateFilesModule();

export default async function prepareCandidateRpm({ root, candidate, rpmPath, rpmRecord }) {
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
  const rpmDirectory = path.dirname(rpmTarget);
  createRepositoryMetadata(rpmDirectory);
  return { rpmDirectory, rpmSha256, rpmRecordUpdated };
}
