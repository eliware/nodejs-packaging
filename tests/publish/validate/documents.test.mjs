import Ajv2020 from "ajv/dist/2020.js";
import { expect, test } from "@jest/globals";
import validatePublishedDocuments from "../../../src/publish/validate/documents.mjs";

test("validates each published metadata document against its schema", async () => {
  const readFileImpl = async (file) =>
    file.endsWith(".schema.json")
      ? JSON.stringify({ type: "object", required: ["ready"] })
      : JSON.stringify({ ready: true });
  await expect(
    validatePublishedDocuments({
      root: "/virtual/published",
      schemaRoot: "/virtual/schemas",
      ajv: new Ajv2020({ allErrors: true, strict: false }),
      readFileImpl,
    }),
  ).resolves.toEqual([]);
});

test("returns failures for invalid published documents", async () => {
  const readFileImpl = async (file) =>
    file.endsWith(".schema.json")
      ? JSON.stringify({ type: "object", required: ["ready"] })
      : JSON.stringify({});
  const failures = await validatePublishedDocuments({
    root: "/virtual/published",
    schemaRoot: "/virtual/schemas",
    ajv: new Ajv2020({ allErrors: true, strict: false }),
    readFileImpl,
  });
  expect(failures).toHaveLength(5);
  expect(failures[0]).toContain("metadata/catalog.json:");
});

test("checks image records in catalog history and image lists", async () => {
  const imageId = "https://eliware.org/schemas/nodejs/image-record-0.1.0.json";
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
    if (file.endsWith("image-record.schema.json"))
      return JSON.stringify({ $id: imageId, type: "object", required: ["ready"] });
    if (file.endsWith("catalog.json"))
      return JSON.stringify({
        stable: { latest: { image: { ready: true } }, items: [{ image: {} }] },
      });
    return JSON.stringify({});
  };
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  ajv.addSchema({ $id: imageId, type: "object", required: ["ready"] });
  const failures = await validatePublishedDocuments({
    root: "/virtual/published",
    schemaRoot: "/virtual/schemas",
    ajv,
    readFileImpl,
  });
  expect(failures).toEqual(
    expect.arrayContaining([expect.stringContaining("metadata/catalog.json:")]),
  );
});
