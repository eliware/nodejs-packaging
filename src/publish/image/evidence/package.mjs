import { readFile } from "node:fs/promises";
import path from "node:path";

export default async function writePackageEvidence({ stage, generationId, files }) {
  const packagePath = path.join(stage, "metadata/provenance/package.json");
  const packageProvenance = JSON.parse(await readFile(packagePath, "utf8"));
  packageProvenance.generation_id = generationId;
  await files.writeJson(packagePath, packageProvenance);
  return packagePath;
}
