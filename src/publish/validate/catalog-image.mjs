import path from "node:path";
import validateImageRecord from "./image.mjs";

export default async function validateCatalogImage({ root, validator, ajv, readFileImpl }) {
  const catalog = JSON.parse(await readFileImpl(path.join(root, "metadata/catalog.json"), "utf8"));
  return validateImageRecord({ catalog, validator, ajv });
}
