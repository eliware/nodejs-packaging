import runDocker from "../docker.mjs";
import publishImage from "../publish.mjs";
import createBuildkitRegistry from "../buildkit/registry.mjs";
import createBuildkitTools from "../buildkit/tools.mjs";

const { runImageTool } = createBuildkitTools();

export default async function publishLatestImage(image, repository, expectedDigest) {
  if (process.env.NODEJS_IMAGE_BACKEND === "buildkit") {
    const buildkit = createBuildkitRegistry(runImageTool);
    if (buildkit.registryDigest(image) !== expectedDigest)
      throw new Error(`versioned image digest does not match ${expectedDigest}`);
    return buildkit.promoteImage(repository, expectedDigest);
  }
  const latestImage = `${repository}:latest`;
  runDocker(["pull", image], { stdio: "inherit" });
  const inspect = runDocker(["image", "inspect", image], { encoding: "utf8" });
  const repoDigests = JSON.parse(inspect.stdout)[0]?.RepoDigests || [];
  if (!repoDigests.includes(`${repository}@${expectedDigest}`))
    throw new Error(`versioned image digest does not match ${expectedDigest}`);
  runDocker(["tag", image, latestImage], { stdio: "inherit" });
  const latestDigest = await publishImage(latestImage);
  if (latestDigest !== expectedDigest)
    throw new Error(`latest image digest ${latestDigest} does not match ${expectedDigest}`);
  return latestDigest;
}
