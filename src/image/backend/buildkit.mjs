import buildWithBuildkit from "../buildkit.mjs";

export default async function buildBuildkitBackend(input) {
  await buildWithBuildkit(input);
}
