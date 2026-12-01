import loadImageValidator from "./image-validator.mjs";

export default async function validateImageRecord({
  catalog,
  validator,
  schemaRoot,
  ajv,
  readFileImpl,
}) {
  const image = catalog.stable?.latest?.image;
  if (!image) return null;
  const imageValidator = validator || (await loadImageValidator({ schemaRoot, ajv, readFileImpl }));
  if (!imageValidator(image))
    return `metadata/catalog.json: ${ajv.errorsText(imageValidator.errors)}`;
  return null;
}
