import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import validateAndReadGenerationMetadata from "../../../../src/publish/rollback/validation/metadata.mjs";

test("loads and parses active metadata and the release manifest", async () => {
  const root = "/virtual/generation";
  const generation = "generation-1";
  const active = { metadata_version: "0.1.0", schema: 1, generation };
  const manifest = {
    metadata_version: "0.1.0",
    schema: 1,
    generation_id: generation,
    signed: true,
    publication_ready: true,
    files: [],
  };
  const load = jest.fn(async (file) =>
    JSON.stringify(file.endsWith("active-generation.json") ? active : manifest),
  );
  await expect(validateAndReadGenerationMetadata(root, generation, load)).resolves.toEqual({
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

test("rejects metadata that does not match the generation", async () => {
  const load = async (file) =>
    JSON.stringify(
      file.endsWith("active-generation.json")
        ? { metadata_version: "0.1.0", schema: 1, generation: "other" }
        : {},
    );
  await expect(
    validateAndReadGenerationMetadata("/virtual/generation", "generation-1", load),
  ).rejects.toThrow("generation metadata does not match its directory");
});

test("rejects manifests that are not ready for publication", async () => {
  const generation = "generation-1";
  const load = async (file) =>
    JSON.stringify(
      file.endsWith("active-generation.json")
        ? { metadata_version: "0.1.0", schema: 1, generation }
        : { metadata_version: "0.1.0", schema: 1, generation_id: generation, files: [] },
    );
  await expect(
    validateAndReadGenerationMetadata("/virtual/generation", generation, load),
  ).rejects.toThrow("generation manifest is not publication ready");
});

test("uses the filesystem reader by default", async () => {
  await expect(
    validateAndReadGenerationMetadata("/path-that-does-not-exist", "generation-1"),
  ).rejects.toThrow();
});
