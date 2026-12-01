import path from "node:path";

const documents = {
  catalog: "metadata/catalog.json",
  "repository-index": "metadata/repository-index.json",
  "active-generation": "metadata/active-generation.json",
  generation: "generation.json",
  "release-manifest": "metadata/release-manifest.json",
};

export default async function validatePublishedDocuments({ root, schemaRoot, ajv, readFileImpl }) {
  const failures = [];
  for (const [name, file] of Object.entries(documents)) {
    const schema = JSON.parse(
      await readFileImpl(path.join(schemaRoot, `${name}.schema.json`), "utf8"),
    );
    const validator = ajv.compile(schema);
    const value = JSON.parse(await readFileImpl(path.join(root, file), "utf8"));
    if (!validator(value)) failures.push(`${file}: ${ajv.errorsText(validator.errors)}`);
  }
  return failures;
}
