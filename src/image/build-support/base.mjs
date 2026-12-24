import getBaseImageDigest from "../base-image.mjs";
import runDocker from "../docker.mjs";
import createBaseImageCommands from "../runtime/commands.mjs";

export default async function resolveImageBuildBase(expectedDigest) {
  const baseImage = "quay.io/centos/centos:stream10";
  const baseDigest = await getBaseImageDigest({
    baseImage,
    ...createBaseImageCommands(runDocker),
  });
  if (expectedDigest && baseDigest !== expectedDigest)
    throw new Error(
      `CentOS base image changed during the conductor run: expected ${expectedDigest}, found ${baseDigest}`,
    );
  return { baseImage, baseDigest };
}
