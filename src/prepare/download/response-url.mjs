import validateDownloadUrl from "./validate-url.mjs";

export default function createResponseUrlValidator(url, trustedHosts) {
  validateDownloadUrl(url, trustedHosts);
  return (responseUrl) => validateDownloadUrl(responseUrl || url, trustedHosts);
}
