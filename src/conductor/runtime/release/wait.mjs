import { readFile } from "node:fs/promises";

export default async function waitForPublishedRelease({ repositoryRoot }, version, npmVersion) {
  const catalog = JSON.parse(await readFile(`${repositoryRoot}/metadata/catalog.json`, "utf8"));
  if (
    catalog.stable?.latest?.node_version !== version ||
    catalog.stable?.latest?.npm?.version !== npmVersion
  )
    throw new Error(`local catalog does not contain Node.js ${version} and npm ${npmVersion}`);
}
