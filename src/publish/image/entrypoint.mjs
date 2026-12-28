import loadImagePublicationInput from "./input.mjs";
import publishImageGeneration from "./record.mjs";

export default async function main(argv = process.argv.slice(2), dependencies = {}) {
  const input = await loadImagePublicationInput(argv, dependencies.env || process.env);
  return publishImageGeneration(input, dependencies);
}
