import validateDownloadResponse from "./response.mjs";

export default async function requestDownload(url, trustedHosts, fetchFile) {
  const response = await fetchFile(url, { signal: AbortSignal.timeout(120_000) });
  return validateDownloadResponse(response, url, trustedHosts);
}
