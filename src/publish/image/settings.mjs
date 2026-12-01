import path from "node:path";
import resolveSigningSettings from "../settings/signing.mjs";

export default function loadImagePublicationSettings(argv, env) {
  const recordPath = path.resolve(argv[0] || "");
  if (!argv[0]) throw new Error("pass the published image record path");
  const { repositoryRoot, keyFingerprint, gpgHome } = resolveSigningSettings(env);
  if (!/^[A-F0-9]{40}$/.test(keyFingerprint || ""))
    throw new Error("set NODEJS_SIGNING_KEY to the signing key fingerprint");
  return { recordPath, repositoryRoot, keyFingerprint, gpgHome };
}
