import { readFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import validateImageRecord from "./image.mjs";
import loadImageValidator from "./image-validator.mjs";
import validatePublishedDocuments from "./documents.mjs";
export default async function validatePublishedMetadata(
  root,
  {
    schemaRoot = path.resolve("config/schemas"),
    ajv = new Ajv2020({ allErrors: true, strict: false }),
    readFileImpl = readFile,
  } = {},
) {
  addFormats(ajv);
  const imageValidator = await loadImageValidator({ schemaRoot, ajv, readFileImpl });
  const failures = await validatePublishedDocuments({ root, schemaRoot, ajv, readFileImpl });
  const catalog = JSON.parse(await readFileImpl(path.join(root, "metadata/catalog.json"), "utf8"));
  const imageFailure = await validateImageRecord({ catalog, validator: imageValidator, ajv });
  if (imageFailure) failures.push(imageFailure);
  if (failures.length)
    throw new Error(`published metadata schema validation failed: ${failures.join("; ")}`);
  return true;
}
