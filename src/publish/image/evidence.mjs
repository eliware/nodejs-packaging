import { rm } from "node:fs/promises";
import sign from "../sign.mjs";
import writePackageEvidence from "./evidence/package.mjs";
import writeImageValidation from "./evidence/validation.mjs";
import writeImageProvenance from "./evidence/provenance.mjs";

export default async function writeImageEvidence({
  stage,
  image,
  imageRecord,
  generationId,
  generated,
  keyFingerprint,
  gpgHome,
  files,
}) {
  const packageProvenancePath = await writePackageEvidence({ stage, generationId, files });
  await rm(`${packageProvenancePath}.asc`, { force: true });
  await sign(packageProvenancePath, keyFingerprint, gpgHome);
  await writeImageValidation({ stage, image, generated, files });
  const imageProvenancePath = await writeImageProvenance({
    stage,
    image,
    imageRecord,
    generationId,
    generated,
    files,
  });
  await sign(imageProvenancePath, keyFingerprint, gpgHome);
}
