import { readFile } from "node:fs/promises";
import path from "node:path";
import publishLatestImage from "./publish/entrypoint.mjs";

export default async function loadImageBuildSettings({
  root,
  args,
  version,
  env = process.env,
  readFileImpl = readFile,
}) {
  const target = JSON.parse(
    await readFileImpl(path.join(root, "build-config/target.json"), "utf8"),
  );
  const repositoryRoot = path.resolve(
    env.NODEJS_REPOSITORY_ROOT || "/var/eliware/nodejs-repository",
  );
  if (args.has("publish-latest")) {
    await publishLatestImage({ root, version, repository: target.image, repositoryRoot });
    return null;
  }
  return { target, repositoryRoot };
}
