import replaceEvidenceSignature from "./evidence/replace-signature.mjs";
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
  await replaceEvidenceSignature(packageProvenancePath, keyFingerprint, gpgHome);
  await writeImageValidation({ stage, image, generated, files });
  const imageProvenancePath = await writeImageProvenance({
    stage,
    image,
    imageRecord,
    generationId,
    generated,
    files,
  });
  await replaceEvidenceSignature(imageProvenancePath, keyFingerprint, gpgHome);
}
