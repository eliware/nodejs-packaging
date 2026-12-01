import Ajv2020 from "ajv/dist/2020.js";
import { expect, jest, test } from "@jest/globals";
import validateImageRecord from "../../../src/publish/validate/image.mjs";
import validatePublishedDocuments from "../../../src/publish/validate/documents.mjs";

const schema = { type: "object", required: ["ready"] };
const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
const readFileImpl = jest.fn(async () => JSON.stringify(schema));
const input = { schemaRoot: "/schemas", ajv, readFileImpl };

test("skips validation when the catalog has no image record", async () => {
  await expect(
    validateImageRecord({ ...input, catalog: { stable: { latest: {} } } }),
  ).resolves.toBe(null);
  expect(readFileImpl).not.toHaveBeenCalled();
});

test("validates image records and reports schema failures", async () => {
  await expect(
    validateImageRecord({
      ...input,
      catalog: { stable: { latest: { image: { ready: true } } } },
    }),
  ).resolves.toBeNull();
  await expect(
    validateImageRecord({
      ...input,
      catalog: { stable: { latest: { image: {} } } },
    }),
  ).resolves.toContain("metadata/catalog.json:");
});

test("checks image references throughout catalog releases and image history", async () => {
  const imageId = "https://eliware.org/schemas/nodejs/image-record-0.1.0.json";
  const imageSchema = { $id: imageId, type: "object", required: ["ready"] };
  const readFileImpl = async (file) => {
    if (file.endsWith("catalog.schema.json"))
      return JSON.stringify({
        type: "object",
        properties: {
          stable: {
            type: "object",
            properties: {
              latest: { $ref: "#/$defs/release" },
              items: { type: "array", items: { $ref: "#/$defs/release" } },
            },
          },
          images: { type: "array", items: { $ref: imageId } },
        },
        $defs: { release: { type: "object", properties: { image: { $ref: imageId } } } },
      });
    if (file.endsWith("image-record.schema.json")) return JSON.stringify(imageSchema);
    if (file.endsWith("catalog.json"))
      return JSON.stringify({
        stable: { latest: { image: { ready: true } }, items: [{ image: {} }] },
      });
    return JSON.stringify({});
  };
  const imageAjv = new Ajv2020({ allErrors: true, strict: false });
  imageAjv.addSchema(imageSchema);
  const failures = await validatePublishedDocuments({
    root: "/published",
    schemaRoot: "/schemas",
    ajv: imageAjv,
    readFileImpl,
  });
  expect(failures).toEqual(
    expect.arrayContaining([expect.stringContaining("metadata/catalog.json:")]),
  );
});
