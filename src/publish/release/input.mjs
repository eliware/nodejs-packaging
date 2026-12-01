import path from "node:path";
import parseArguments from "../../cli/arguments.mjs";
import resolveSigningSettings from "../settings/signing.mjs";

export default function loadReleaseInput(argv, environment = process.env) {
  const args = parseArguments(argv);
  const version = args.get("version");
  const candidateRoot = path.resolve(args.get("candidate") || "");
  const { repositoryRoot, keyFingerprint, gpgHome } = resolveSigningSettings(
    environment,
    args.get("repository"),
  );
  if (!/^26\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || ""))
    throw new Error("pass a stable Node.js 26 version with --version");
  if (!args.get("candidate")) throw new Error("pass a repository candidate with --candidate");
  if (!/^[A-F0-9]{40}$/.test(keyFingerprint || ""))
    throw new Error("set NODEJS_SIGNING_KEY to the signing key fingerprint");
  return { version, candidateRoot, repositoryRoot, keyFingerprint, gpgHome };
}
