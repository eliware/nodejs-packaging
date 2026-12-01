import Ajv2020 from "ajv/dist/2020.js";
import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import loadImageValidator from "../../../src/publish/validate/image-validator.mjs";

test("loads and compiles the image schema for reuse", async () => {
  const schema = {
    $id: "https://example.test/image.json",
    type: "object",
    required: ["ready"],
  };
  const readFileImpl = jest.fn(async () => JSON.stringify(schema));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validator = await loadImageValidator({
    schemaRoot: "/schemas",
    ajv,
    readFileImpl,
  });
  expect(validator({ ready: true })).toBe(true);
  expect(validator({})).toBe(false);
  expect(readFileImpl).toHaveBeenCalledTimes(1);
  expect(ajv.getSchema(schema.$id)).toBe(validator);
});

test("uses the default schema file reader", async () => {
  const validator = await loadImageValidator({
    schemaRoot: path.resolve("config/schemas"),
    ajv: new Ajv2020({ allErrors: true, strict: false }),
  });
  expect(typeof validator).toBe("function");
});
