import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function loadLocalRelease(repositoryRoot, version, read = readFile) {
  const [catalogText, activeText] = await Promise.all([
    read(path.join(repositoryRoot, "metadata/catalog.json"), "utf8"),
    read(path.join(repositoryRoot, "metadata/active-generation.json"), "utf8"),
  ]);
  const catalog = JSON.parse(catalogText);
  const active = JSON.parse(activeText);
  if (
    catalog.metadata_version !== "0.1.0" ||
    catalog.node_major !== 26 ||
    catalog.target?.architecture !== "x86_64"
  )
    throw new Error("local catalog does not match the Node.js 26 x86_64 release contract");
  if (catalog.active_generation !== active.generation)
    throw new Error("local catalog and active generation pointer do not match");

  const publishedRelease = catalog.stable?.latest;
  if (
    publishedRelease?.node_version !== version ||
    publishedRelease.package?.name !== "eliware-node26"
  )
    throw new Error(`local repository does not publish eliware-node26 ${version}`);
  if (publishedRelease.generation_id !== active.generation)
    throw new Error("local release does not belong to the active repository generation");
  if (!/^[a-f\d]{64}$/.test(publishedRelease.package.sha256 || ""))
    throw new Error("local catalog does not provide a valid RPM checksum");
  const rpmPath = publishedRelease.package.path;
  if (typeof rpmPath !== "string" || !/^el10\/x86_64\/stable\/[^/]+\.rpm$/.test(rpmPath))
    throw new Error("local catalog contains an invalid RPM path");
  return {
    catalog,
    publishedRelease,
    generationId: active.generation,
    rpmPath: path.join(repositoryRoot, rpmPath),
  };
}
