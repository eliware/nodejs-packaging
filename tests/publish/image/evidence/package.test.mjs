import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: writePackageEvidence } =
  await import("../../../../src/publish/image/evidence/package.mjs");

test("updates the package evidence generation identifier", async () => {
  const file = path.join("/virtual", "metadata/provenance/package.json");
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify({ package: "nodejs26" }));
  const files = {
    writeJson: jest.fn(async (target, value) => fs.writeFile(target, JSON.stringify(value))),
  };
  await expect(
    writePackageEvidence({ stage: "/virtual", generationId: "generation-1", files }),
  ).resolves.toBe(file);
  expect(JSON.parse(await fs.readFile(file, "utf8"))).toEqual({
    package: "nodejs26",
    generation_id: "generation-1",
  });
});
