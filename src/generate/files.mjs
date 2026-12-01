import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";

async function hashFile(
  file,
  algorithm = "sha256",
  encoding = "hex",
  createStream = createReadStream,
) {
  const hash = createHash(algorithm);
  for await (const chunk of createStream(file)) hash.update(chunk);
  return hash.digest(encoding);
}

export default function generateFilesModule() {
  return { hashFile };
}
