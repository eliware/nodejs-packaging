import createResponseUrlValidator from "./response-url.mjs";

export default function validateDownloadResponse(response, url, trustedHosts) {
  if (!response.ok) throw new Error(`download failed with HTTP ${response.status}: ${url}`);
  createResponseUrlValidator(url, trustedHosts)(response.url);
  return response;
}
