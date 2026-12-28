export default function validateGenerationSignatureStatus(output, keyFingerprint) {
  const validSignature = String(output || "")
    .split("\n")
    .find((line) => line.startsWith("[GNUPG:] VALIDSIG "));
  const fields = validSignature?.trim().split(/\s+/) || [];
  const signer = fields[2];
  const primaryFingerprint = fields.length > 11 ? fields.at(-1) : signer;
  if (primaryFingerprint !== keyFingerprint)
    throw new Error("generation signature was not made by the trusted release signing key");
}
