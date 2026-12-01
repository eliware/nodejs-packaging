import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import readGenerationMetadata from "../../../../src/publish/rollback/metadata/reader.mjs";

test("loads and parses active metadata and the release manifest", async () => {
  const root = "/virtual/generation";
  const active = { generation: "generation-1" };
  const manifest = { generation_id: "generation-1", files: [] };
  const load = jest.fn(async (file) =>
    JSON.stringify(file.endsWith("active-generation.json") ? active : manifest),
  );
  await expect(readGenerationMetadata(root, load)).resolves.toEqual({
    active,
    manifest,
    manifestPath: path.join(root, "metadata/release-manifest.json"),
  });
  expect(load).toHaveBeenNthCalledWith(
    1,
    path.join(root, "metadata/active-generation.json"),
    "utf8",
  );
  expect(load).toHaveBeenNthCalledWith(
    2,
    path.join(root, "metadata/release-manifest.json"),
    "utf8",
  );
});
