const RELEASE_INDEX_URL = "https://nodejs.org/dist/index.json";
import selectNodeRelease from "./select-release.mjs";

export default async function discoverLatestRelease(fetchImpl = fetch, requestedVersion = null) {
  const response = await fetchImpl(RELEASE_INDEX_URL, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Node.js release index returned HTTP ${response.status}`);

  const releases = await response.json();
  if (!Array.isArray(releases)) throw new Error("Node.js release index must contain an array");

  return selectNodeRelease(releases, requestedVersion);
}
