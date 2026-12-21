export default async function getBaseImageDigest({ baseImage, runCommand, runCommandCapture }) {
  if (process.env.NODEJS_IMAGE_BACKEND === "buildkit") {
    const result = await runCommandCapture(
      "skopeo",
      ["inspect", "--format", "{{.Digest}}", `docker://${baseImage}`],
      { quiet: true },
    );
    const digest = result.stdout.trim();
    if (!/^sha256:[a-f0-9]{64}$/.test(digest))
      throw new Error(`Registry did not report an immutable digest for ${baseImage}`);
    return `${baseImage.slice(0, baseImage.lastIndexOf(":"))}@${digest}`;
  }
  await runCommand("docker", ["pull", baseImage]);
  const result = await runCommandCapture("docker", ["image", "inspect", baseImage], {
    quiet: true,
  });
  const inspect = JSON.parse(result.stdout)[0];
  const digest = inspect.RepoDigests?.find((item) =>
    item.startsWith("quay.io/centos/centos@sha256:"),
  );
  if (!digest) throw new Error(`Docker did not report an immutable digest for ${baseImage}`);
  return digest;
}
