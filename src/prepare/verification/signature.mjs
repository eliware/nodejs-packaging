import verifySignature from "../signature.mjs";

export default async function verifyNodeSignature({ keyringDir, signaturePath, checksumsPath }) {
  return verifySignature(keyringDir, signaturePath, checksumsPath);
}
