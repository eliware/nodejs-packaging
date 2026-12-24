export default function createBuildkitRegistry(run) {
  function registryDigest(image) {
    const digest = run("skopeo", ["inspect", "--format", "{{.Digest}}", `docker://${image}`]);
    if (!/^sha256:[a-f0-9]{64}$/.test(digest))
      throw new Error("Registry did not return a valid image digest");
    return digest;
  }

  function promoteImage(repository, digest) {
    if (!/^sha256:[a-f0-9]{64}$/.test(digest)) throw new Error("Invalid image digest");
    run("skopeo", [
      "copy",
      "--all",
      "--preserve-digests",
      `docker://${repository}@${digest}`,
      `docker://${repository}:latest`,
    ]);
    const latest = registryDigest(`${repository}:latest`);
    if (latest !== digest)
      throw new Error(`latest image digest ${latest} does not match ${digest}`);
    return latest;
  }

  return { registryDigest, promoteImage };
}
