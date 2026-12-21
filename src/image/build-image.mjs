import path from "node:path";
import { writeFile } from "node:fs/promises";

export default async function buildImage({
  runDocker,
  root,
  version,
  publishedRelease,
  rpmData,
  publicKeyData,
  generationId,
  image,
  baseDigest,
  context,
}) {
  await writeFile(path.join(context, "eliware-node26.rpm"), rpmData);
  await writeFile(path.join(context, "RPM-GPG-KEY-ELIWARE-NODEJS"), publicKeyData);
  return runDocker(
    [
      "build",
      "--file",
      path.join(root, "containers/centos10-node26.Dockerfile"),
      "--build-arg",
      `NODE_VERSION=${version}`,
      "--build-arg",
      `NPM_VERSION=${publishedRelease.npm.version}`,
      "--build-arg",
      `SOURCE_SHA256=${publishedRelease.source.sha256}`,
      "--build-arg",
      `BASE_IMAGE_DIGEST=${baseDigest.slice(baseDigest.lastIndexOf("@") + 1)}`,
      "--build-arg",
      `REPOSITORY_GENERATION=${generationId}`,
      "--tag",
      image,
      context,
    ],
    { stdio: "inherit" },
  );
}
