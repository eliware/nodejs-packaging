import verifyNodeSignature from "./signature.mjs";

export default async function verifyTrustedKey(input) {
  const fingerprint = await verifyNodeSignature(input);
  if (!input.keyConfig.fingerprints.includes(fingerprint))
    throw new Error(`Node.js checksum signature uses an unapproved key: ${fingerprint}`);
  return fingerprint;
}
