import path from "node:path";
import { readFile } from "node:fs/promises";

export default async function loadReportCardLogo(root, readFileImpl = readFile) {
  const logo = await readFileImpl(path.join(root, "assets/eliware-brand.svg"));
  return `data:image/svg+xml;base64,${logo.toString("base64")}`;
}
