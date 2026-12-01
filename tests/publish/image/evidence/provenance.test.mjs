import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: writeImageProvenance } =
  await import("../../../../src/publish/image/evidence/provenance.mjs");

test("writes image provenance and returns its path", async () => {
  const image = {
    source_release: "26.13.1",
    local_image_id: "sha256:local",
    source_sha256: "a".repeat(64),
    base_image: "centos:stream10",
    base_image_digest: "sha256:base",
  };
  const imageRecord = { provenance_path: "metadata/provenance/images/nodejs26-26.13.1.json" };
  const files = {
    writeJson: async (file, value) => {
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(value));
    },
  };
  const file = await writeImageProvenance({
    stage: "/virtual",
    image,
    imageRecord,
    generationId: "generation-1",
    generated: "2026-11-19T12:00:00.000Z",
    files,
  });
  expect(file).toMatch(/metadata[\\/]provenance[\\/]images[\\/]nodejs26-26\.13\.1\.json$/);
  expect(JSON.parse(await fs.readFile(file, "utf8"))).toEqual(
    expect.objectContaining({ generation_id: "generation-1", image: imageRecord }),
  );
});
