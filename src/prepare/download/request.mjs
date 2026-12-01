import createResponseUrlValidator from "./response-url.mjs";

export default async function requestDownload(url, trustedHosts, fetchFile) {
  const validateResponseUrl = createResponseUrlValidator(url, trustedHosts);
  const response = await fetchFile(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`download failed with HTTP ${response.status}: ${url}`);
  validateResponseUrl(response.url);
  return response;
}
