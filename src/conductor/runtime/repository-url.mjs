export default function validateConductorRepositoryUrl(repositoryUrl, dryRun) {
  if (!repositoryUrl.startsWith("https://"))
    throw new Error("NODEJS_REPOSITORY_URL must use HTTPS");
  if (dryRun) return;
  const endpoint = new URL(repositoryUrl);
  if (
    endpoint.origin !== "https://nodejs.eliware.org" ||
    endpoint.pathname !== "/" ||
    endpoint.search ||
    endpoint.hash
  )
    throw new Error("wet runs require the production Node.js service URL");
}
