import { rm } from "node:fs/promises";
import sign from "../../sign.mjs";

export default async function replaceEvidenceSignature(file, keyFingerprint, gpgHome) {
  await rm(`${file}.asc`, { force: true });
  await sign(file, keyFingerprint, gpgHome);
}
