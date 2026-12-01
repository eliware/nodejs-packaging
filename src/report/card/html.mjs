import renderReleaseCardHtml from "../html.mjs";
import loadReportCardLogo from "./logo.mjs";

export default async function createReportCardHtml(root, details) {
  const logoData = await loadReportCardLogo(root);
  return renderReleaseCardHtml({ ...details, logoData });
}
