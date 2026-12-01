import prepareManifestData from "./manifest-data.mjs";
import sign from "./sign.mjs";

export default async function writeReleaseManifest({
  stagingRoot,
  keyFingerprint,
  gpgHome,
  files,
}) {
  const { manifestPath, manifest } = await prepareManifestData({
    root: stagingRoot,
    fields: { signed: true, publication_ready: true },
    files,
  });
  await files.writeJson(manifestPath, manifest);
  await sign(manifestPath, keyFingerprint, gpgHome);
}
