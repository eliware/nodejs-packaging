import publishLatestImageCommand from "./command.mjs";

export default async function publishLatestImage({ root, version, repository, repositoryRoot }) {
  await publishLatestImageCommand({ root, version, repository, repositoryRoot });
}
