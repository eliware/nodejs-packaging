import { readFile } from "node:fs/promises";
import planRelease from "../plan.mjs";

export default async function prepareReleasePlan({
  repositoryRoot,
  runId,
  getBaseImageDigest,
  saveState,
  setStage,
  discoverNode,
  discoverNpm,
}) {
  const catalog = JSON.parse(await readFile(`${repositoryRoot}/metadata/catalog.json`, "utf8"));
  const pointer = JSON.parse(
    await readFile(`${repositoryRoot}/metadata/active-generation.json`, "utf8"),
  );
  if (catalog.metadata_version !== "0.1.0" || catalog.node_major !== 26)
    throw new Error("local catalog does not match the Node.js 26 release contract");
  if (catalog.active_generation !== pointer.generation)
    throw new Error("local catalog and active generation pointer do not match");

  setStage("upstream-check");
  const [release, npmRelease, currentBaseDigest] = await Promise.all([
    discoverNode(),
    discoverNpm(),
    getBaseImageDigest(),
  ]);
  const published = catalog.stable?.latest;
  const publishedImage =
    catalog.images?.find((image) => image.node_version === published?.node_version) ||
    published?.image ||
    null;
  const plan = planRelease({
    latestNodeVersion: release.node_version,
    publishedNodeVersion: published?.node_version || null,
    latestNpmVersion: npmRelease.version,
    publishedNpmVersion: published?.npm?.version || null,
    publishedBaseImageDigest: publishedImage?.base_image_digest || null,
    currentBaseImageDigest: currentBaseDigest,
    publishedImageDigest: publishedImage?.digest || null,
  });
  const nodeVersion = plan.buildRpm ? release.node_version : published?.node_version;
  if (!nodeVersion)
    throw new Error("no Node.js RPM is published and discovery returned no version");
  await saveState({
    run_id: runId,
    stage: "upstream-check",
    node_version: release.node_version,
    npm_version: npmRelease.version,
    base_image_digest: currentBaseDigest,
    plan,
  });
  console.log(
    `[conductor] run=${runId} node=${release.node_version} base=${currentBaseDigest} plan=${plan.reason}`,
  );
  return { catalog, release, npmRelease, currentBaseDigest, plan, nodeVersion };
}
