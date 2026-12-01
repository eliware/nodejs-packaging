import { writeFile } from "node:fs/promises";

export default async function renderReleaseCard({ html, htmlPath, imagePath, renderImage }) {
  await writeFile(htmlPath, html);
  const imageSha256 = await renderImage(htmlPath, imagePath);
  return { htmlPath, imagePath, imageSha256 };
}
