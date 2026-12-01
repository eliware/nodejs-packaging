import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: loadImagePublicationFiles } =
  await import("../../../src/publish/image/publication-files.mjs");

test("loads the image record, active generation, and catalog", async () => {
  const root = "/virtual/image-publication-files";
  const recordPath = path.join(root, "image.json");
  const metadata = path.join(root, "repository/metadata");
  await fs.mkdir(metadata, { recursive: true });
  await fs.writeFile(recordPath, JSON.stringify({ tag: "26.13.1" }));
  await fs.writeFile(
    path.join(metadata, "active-generation.json"),
    JSON.stringify({ generation: "generation-1" }),
  );
  await fs.writeFile(
    path.join(metadata, "catalog.json"),
    JSON.stringify({ stable: { latest: { node_version: "26.13.1" } } }),
  );
  await expect(
    loadImagePublicationFiles({ recordPath, repositoryRoot: path.join(root, "repository") }),
  ).resolves.toEqual({
    record: { tag: "26.13.1" },
    active: { generation: "generation-1" },
    catalog: { stable: { latest: { node_version: "26.13.1" } } },
  });
});
