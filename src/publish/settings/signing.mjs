import path from "node:path";

export default function resolveSigningSettings(environment, repositoryOverride) {
  return {
    repositoryRoot: path.resolve(
      repositoryOverride || environment.NODEJS_REPOSITORY_ROOT || "/var/eliware/nodejs-repository",
    ),
    keyFingerprint: environment.NODEJS_SIGNING_KEY,
    gpgHome: path.resolve(environment.NODEJS_GNUPGHOME || "/var/lib/eliware/nodejs-signing/gnupg"),
  };
}
