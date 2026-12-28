import addFormats from "ajv-formats";
import loadImageValidator from "./image-validator.mjs";

export default async function setupPublishedMetadataValidator({ schemaRoot, ajv, readFileImpl }) {
  addFormats(ajv);
  return loadImageValidator({ schemaRoot, ajv, readFileImpl });
}
