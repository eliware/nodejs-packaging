import { readFile } from "node:fs/promises";
import path from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import setupPublishedMetadataValidator from "./setup.mjs";
import validatePublishedDocuments from "./documents.mjs";
import validateCatalogImage from "./catalog-image.mjs";
export default async function validatePublishedMetadata(
  root,
  {
    schemaRoot = path.resolve("config/schemas"),
    ajv = new Ajv2020({ allErrors: true, strict: false }),
    readFileImpl = readFile,
  } = {},
) {
  const imageValidator = await setupPublishedMetadataValidator({ schemaRoot, ajv, readFileImpl });
  const failures = await validatePublishedDocuments({ root, schemaRoot, ajv, readFileImpl });
  const imageFailure = await validateCatalogImage({
    root,
    validator: imageValidator,
    ajv,
    readFileImpl,
  });
  if (imageFailure) failures.push(imageFailure);
  if (failures.length)
    throw new Error(`published metadata schema validation failed: ${failures.join("; ")}`);
  return true;
}
