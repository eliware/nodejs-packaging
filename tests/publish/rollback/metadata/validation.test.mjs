import { expect, test } from "@jest/globals";
import validateGenerationMetadata from "../../../../src/publish/rollback/metadata/validation.mjs";

const generation = "node-v26.1.2-el10-x86_64-20261120112233";
const active = { metadata_version: "0.1.0", schema: 1, generation };
const manifest = {
  metadata_version: "0.1.0",
  schema: 1,
  generation_id: generation,
  signed: true,
  publication_ready: true,
  files: [],
};

test("accepts matching active metadata and a ready manifest", () => {
  expect(() => validateGenerationMetadata(active, manifest, generation)).not.toThrow();
});

test("rejects active metadata for another generation", () => {
  expect(() =>
    validateGenerationMetadata({ ...active, generation: "another" }, manifest, generation),
  ).toThrow("generation metadata does not match its directory");
});

test.each([{ signed: false }, { publication_ready: false }, { files: null }])(
  "rejects a manifest that is not ready: %o",
  (override) => {
    expect(() =>
      validateGenerationMetadata(active, { ...manifest, ...override }, generation),
    ).toThrow("generation manifest is not publication ready");
  },
);
