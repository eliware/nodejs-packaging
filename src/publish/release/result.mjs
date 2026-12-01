export default function writeReleaseResult(
  { generationId, repositoryRoot, rpmSha256, keyFingerprint },
  write = (text) => process.stdout.write(text),
) {
  write(
    `${JSON.stringify(
      {
        generation: generationId,
        repository: repositoryRoot,
        rpm_sha256: rpmSha256,
        signing_key: keyFingerprint,
      },
      null,
      2,
    )}\n`,
  );
}
