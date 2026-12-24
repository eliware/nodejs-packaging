#!/usr/bin/env node
import validateNpmMetadata from "./npm/metadata.mjs";

export default async function discoverLatestNpm(requestedVersion = "latest", fetchImpl = fetch) {
  const metadataUrl = `https://registry.npmjs.org/npm/${encodeURIComponent(requestedVersion)}`;
  const response = await fetchImpl(metadataUrl, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`npm registry returned HTTP ${response.status}`);
  const metadata = await response.json();
  return validateNpmMetadata(requestedVersion, metadata);
}
