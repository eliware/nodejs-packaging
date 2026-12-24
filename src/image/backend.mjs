export default async function runImageBackend({ backend, buildBuildkit, buildDocker }) {
  if (backend === "buildkit") return buildBuildkit();
  return buildDocker();
}
