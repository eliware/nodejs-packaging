import saveDownloadedFile from "./download/file.mjs";
import requestDownload from "./download/request.mjs";

export default async function download(url, destination, trustedHosts, dependencies = {}) {
  const fetchFile = dependencies.fetch || globalThis.fetch;
  const response = await requestDownload(url, trustedHosts, fetchFile);
  await saveDownloadedFile(response.body, destination, dependencies);
}
