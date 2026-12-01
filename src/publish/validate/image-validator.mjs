import path from "node:path";
import { readFile } from "node:fs/promises";

export default async function loadImageValidator({ schemaRoot, ajv, readFileImpl = readFile }) {
  const schema = JSON.parse(
    await readFileImpl(path.join(schemaRoot, "image-record.schema.json"), "utf8"),
  );
  if (schema.$id && !ajv.getSchema(schema.$id)) ajv.addSchema(schema);
  return (schema.$id && ajv.getSchema(schema.$id)) || ajv.compile(schema);
}
