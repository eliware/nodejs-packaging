import { writeFile } from "node:fs/promises";
import path from "node:path";

export default async function writeGenerationMarker(candidate, generationId, generated) {
  await writeFile(
    path.join(candidate, "generation.json"),
    `${JSON.stringify(
      { metadata_version: "0.1.0", schema: 1, generation: generationId, generated },
      null,
      2,
    )}\n`,
  );
}
