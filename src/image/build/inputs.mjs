import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import loadLocalRelease from "../../repository/local-release.mjs";

export default async function loadImageBuildInputs(repositoryRoot, version, dependencies = {}) {
  const loadRelease = dependencies.loadRelease || loadLocalRelease;
  const read = dependencies.readFile || readFile;
  const { publishedRelease, generationId, rpmPath } = await loadRelease(repositoryRoot, version);
  const [rpmData, publicKeyData] = await Promise.all([
    read(rpmPath),
    read(path.join(repositoryRoot, "keys/RPM-GPG-KEY-ELIWARE-NODEJS")),
  ]);
  const rpmSha256 = createHash("sha256").update(rpmData).digest("hex");
  if (rpmSha256 !== publishedRelease.package.sha256)
    throw new Error("local RPM checksum does not match the active repository catalog");
  if (!/^[a-f0-9]{64}$/.test(publishedRelease.source?.sha256 || ""))
    throw new Error("local release does not provide a valid source checksum");
  return { publishedRelease, generationId, rpmData, publicKeyData };
}
