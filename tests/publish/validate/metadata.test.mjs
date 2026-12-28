import publishedCatalog from "../../../test-fixtures/published-repository/metadata/catalog.json" with { type: "json" };
import addFormats from "ajv-formats";
import { expect, jest, test } from "@jest/globals";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import releaseRecordSchema from "../../../config/release-record.schema.json" with { type: "json" };
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";
import manifest from "../../../package.json" with { type: "json" };
import catalogSchema from "../../../config/schemas/catalog.schema.json" with { type: "json" };
import seedCatalog from "../../../templates/catalog.seed.json" with { type: "json" };
import imageRecordSchema from "../../../config/schemas/image-record.schema.json" with { type: "json" };

test("includes metadata validators in production installs", () => {
  expect(manifest.dependencies.ajv).toBeDefined();
  expect(manifest.dependencies["ajv-formats"]).toBeDefined();
});

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
const root = "/virtual/published";
const schemaRoot = path.resolve("config/schemas");
await fs.mkdir(root, { recursive: true });
for (const [name, file] of Object.entries({
  catalog: "metadata/catalog.json",
  "repository-index": "metadata/repository-index.json",
  "active-generation": "metadata/active-generation.json",
  generation: "generation.json",
  "release-manifest": "metadata/release-manifest.json",
})) {
  const schema = `${schemaRoot}/${name}.schema.json`;
  await fs.mkdir(path.dirname(schema), { recursive: true });
  await fs.writeFile(schema, JSON.stringify({ type: "object" }));
  const target = `${root}/${file}`;
  await fs.mkdir(path.dirname(target), { recursive: true });
  const value = name === "catalog" ? { stable: { latest: { image: { repository: "repo" } } } } : {};
  await fs.writeFile(target, JSON.stringify(value));
}
await fs.writeFile(
  `${schemaRoot}/image-record.schema.json`,
  JSON.stringify({
    $id: "https://eliware.org/schemas/nodejs/image-record-0.1.0.json",
    type: "object",
  }),
);
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: validatePublishedMetadata } =
  await import("../../../src/publish/validate/metadata.mjs");

test("validates catalogs with or without image evidence and rejects invalid documents", async () => {
  await expect(validatePublishedMetadata(root)).resolves.toBe(true);
  await fs.writeFile(`${root}/metadata/catalog.json`, "{}");
  await expect(validatePublishedMetadata(root)).resolves.toBe(true);
  await fs.writeFile(
    `${root}/metadata/catalog.json`,
    JSON.stringify({ stable: { latest: { image: {} } } }),
  );
  await fs.writeFile(
    `${schemaRoot}/image-record.schema.json`,
    JSON.stringify({ type: "object", required: ["ready"] }),
  );
  await expect(validatePublishedMetadata(root)).rejects.toThrow("schema validation failed");
  await fs.writeFile(
    `${schemaRoot}/image-record.schema.json`,
    JSON.stringify({
      $id: "https://eliware.org/schemas/nodejs/image-record-0.1.0.json",
      type: "object",
    }),
  );
  await fs.writeFile(
    `${schemaRoot}/catalog.schema.json`,
    JSON.stringify({ type: "object", required: ["ready"] }),
  );
  await expect(validatePublishedMetadata(root)).rejects.toThrow("schema validation failed");
});

test("registers the local image schema for release-record references", async () => {
  await fs.writeFile(
    `${root}/metadata/catalog.json`,
    JSON.stringify({ stable: { latest: { image: {} } } }),
  );
  await fs.writeFile(`${schemaRoot}/catalog.schema.json`, JSON.stringify({ type: "object" }));
  await fs.writeFile(
    `${schemaRoot}/image-record.schema.json`,
    JSON.stringify({
      $id: "https://eliware.org/schemas/nodejs/image-record-0.1.0.json",
      type: "object",
    }),
  );
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  await validatePublishedMetadata(root, { schemaRoot, ajv });
  expect(() => ajv.compile(releaseRecordSchema)).not.toThrow();
});

test("accepts the seed catalog before the first stable release", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  ajv.addSchema(imageRecordSchema);
  expect(ajv.validate(catalogSchema, seedCatalog)).toBe(true);
});

test("requires an image history list in every catalog", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  ajv.addSchema(imageRecordSchema);
  const catalog = structuredClone(seedCatalog);
  delete catalog.images;
  expect(ajv.validate(catalogSchema, catalog)).toBe(false);
});

test("rejects inconsistent stable availability fields", () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  ajv.addSchema(imageRecordSchema);
  for (const stable of [
    { available: false, latest: null, items: [{ node_version: "26.1.0" }] },
    { available: true, latest: null, items: [] },
  ])
    expect(ajv.validate(catalogSchema, { ...seedCatalog, stable })).toBe(false);
});

test("accepts publisher history fields only in the catalog image list", () => {
  const ajv = new Ajv2020({ strict: false });
  addFormats(ajv);
  ajv.addSchema(imageRecordSchema);
  const catalog = structuredClone(publishedCatalog);
  expect(ajv.validate(catalogSchema, catalog)).toBe(true);
  expect(ajv.validate(imageRecordSchema, catalog.images[0])).toBe(false);
  catalog.images[0].unknown = true;
  expect(ajv.validate(catalogSchema, catalog)).toBe(false);
});
