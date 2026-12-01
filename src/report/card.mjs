import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import renderReleaseCardHtml from "./html.mjs";
import renderCard from "./render-card.mjs";
import renderReleaseCard from "./card/render.mjs";
import loadReportCardLogo from "./card/logo.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export default async function createReportCard({
  runId,
  repositoryRoot,
  status,
  statusColor,
  details,
  reason,
  changed,
  renderImage = renderCard,
}) {
  const directory = path.join(repositoryRoot, "metadata/runs", runId);
  await mkdir(directory, { recursive: true });
  const logoData = await loadReportCardLogo(root);
  const html = renderReleaseCardHtml({
    logoData,
    status,
    statusColor,
    details,
    runId,
    reason,
    changed,
  });
  const htmlPath = path.join(directory, "release-card.html");
  const imagePath = path.join(directory, "release-card.png");
  return renderReleaseCard({ html, htmlPath, imagePath, renderImage });
}
