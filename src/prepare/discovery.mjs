import discoverLatestRelease from "../discover/release.mjs";
import discoverLatestNpm from "../discover/npm.mjs";

export default function selectReleaseDiscovery(dependencies = {}) {
  return {
    release:
      dependencies.discoverLatestRelease || ((version) => discoverLatestRelease(fetch, version)),
    npm: dependencies.discoverLatestNpm || discoverLatestNpm,
  };
}
