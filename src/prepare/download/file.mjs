import { createWriteStream } from "node:fs";
import { rename } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import withTemporaryFile from "./file/temporary.mjs";

export default async function saveDownloadedFile(body, destination, dependencies = {}) {
  const writeStream = dependencies.createWriteStream || createWriteStream;
  const pipe = dependencies.pipeline || pipeline;
  const move = dependencies.rename || rename;
  return withTemporaryFile(
    destination,
    async (temporaryPath) => {
      await pipe(body, writeStream(temporaryPath, { flags: "wx", mode: 0o600 }));
      await move(temporaryPath, destination);
    },
    dependencies,
  );
}
