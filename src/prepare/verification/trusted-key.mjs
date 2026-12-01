import verifySignature from "../signature.mjs";

export default async function verifyTrustedKey(input) {
  const fingerprint = await verifySignature(
    input.keyringDir,
    input.signaturePath,
    input.checksumsPath,
  );
  if (!input.keyConfig.fingerprints.includes(fingerprint))
    throw new Error(`Node.js checksum signature uses an unapproved key: ${fingerprint}`);
  return fingerprint;
}
