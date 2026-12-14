import loadLocalRelease from "../../repository/local-release.mjs";
import publishLatestImage from "./latest.mjs";

export default async function publishLatestImageCommand({ repositoryRoot, version, repository }) {
  const { publishedRelease } = await loadLocalRelease(repositoryRoot, version);
  const image = publishedRelease.image;
  if (
    image?.repository !== repository ||
    image.tag !== version ||
    image.validation !== "passed" ||
    !/^sha256:[a-f\d]{64}$/.test(image.digest || "")
  )
    throw new Error("local catalog does not contain a successful image publication");
  return publishLatestImage(`${repository}:${version}`, repository, image.digest);
}
