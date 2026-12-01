import runDocker from "../docker.mjs";
import publishImage from "../publish.mjs";

export default async function publishLatestImage(image, repository, expectedDigest) {
  const latestImage = `${repository}:latest`;
  runDocker(["pull", image], { stdio: "inherit" });
  runDocker(["tag", image, latestImage], { stdio: "inherit" });
  const latestDigest = await publishImage(latestImage);
  if (latestDigest !== expectedDigest)
    throw new Error(`latest image digest ${latestDigest} does not match ${expectedDigest}`);
  return latestDigest;
}
