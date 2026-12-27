import createBuildkit from "../buildkit.mjs";

export default async function buildBuildkitBackend(input) {
  await createBuildkit().buildWithBuildkit(input);
}
