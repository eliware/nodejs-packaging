import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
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

test("rejects malformed timestamps in published documents", async () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv);
  const failures = await validatePublishedDocuments({
    root: "/virtual/published",
    schemaRoot: "/virtual/schemas",
    ajv,
    readFileImpl: async (file) =>
      file.endsWith(".schema.json")
        ? JSON.stringify({
            type: "object",
            required: ["generated"],
            properties: { generated: { type: "string", format: "date-time" } },
          })
        : JSON.stringify({ generated: "not-a-timestamp" }),
  });
  expect(failures).toHaveLength(5);
  expect(failures[0]).toContain("must match format");
});
