import validateDownloadUrl from "./validate-url.mjs";

export default async function requestDownload(url, trustedHosts, fetchFile) {
  validateDownloadUrl(url, trustedHosts);
  const response = await fetchFile(url, { signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`download failed with HTTP ${response.status}: ${url}`);
  validateDownloadUrl(response.url || url, trustedHosts);
  return response;
}
