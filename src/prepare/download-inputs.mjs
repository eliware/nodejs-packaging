import download from "./download.mjs";

const nodeReleaseHosts = ["nodejs.org", "raw.githubusercontent.com"];
const npmRegistryHosts = ["registry.npmjs.org"];

export default async function downloadReleaseInputs({
  release,
  npmRelease,
  archivePath,
  checksumsPath,
  signaturePath,
  npmArchivePath,
  keyringPath,
  downloadFile = download,
}) {
  await downloadFile(release.source.url, archivePath, nodeReleaseHosts);
  await downloadFile(release.source.checksums_url, checksumsPath, nodeReleaseHosts);
  await downloadFile(release.source.signature_url, signaturePath, nodeReleaseHosts);
  await downloadFile(npmRelease.url, npmArchivePath, npmRegistryHosts);
  await downloadFile(
    "https://raw.githubusercontent.com/nodejs/release-keys/main/gpg-only-active-keys/pubring.kbx",
    keyringPath,
    nodeReleaseHosts,
  );
}
