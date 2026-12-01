import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: writeGenerationMarker } = await import("../../src/generate/generation.mjs");

test("writes the generation marker document", async () => {
  const candidate = "/virtual/generation-marker";
  await fs.mkdir(candidate, { recursive: true });
  await writeGenerationMarker(candidate, "generation-1", "2026-12-01T12:00:00.000Z");
  await expect(fs.readFile(path.join(candidate, "generation.json"), "utf8")).resolves.toBe(
    `${JSON.stringify(
      {
        metadata_version: "0.1.0",
        schema: 1,
        generation: "generation-1",
        generated: "2026-12-01T12:00:00.000Z",
      },
      null,
      2,
    )}\n`,
  );
});
