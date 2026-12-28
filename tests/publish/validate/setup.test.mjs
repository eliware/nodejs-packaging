import { expect, jest, test } from "@jest/globals";
import Ajv2020 from "ajv/dist/2020.js";
import setupPublishedMetadataValidator from "../../../src/publish/validate/setup.mjs";

test("adds format validators and loads the image schema validator", async () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const readFileImpl = jest
    .fn()
    .mockResolvedValue(
      '{"$id":"image-record","type":"object","properties":{"date":{"type":"string","format":"date-time"}}}',
    );
  await expect(
    setupPublishedMetadataValidator({ schemaRoot: "/schemas", ajv, readFileImpl }),
  ).resolves.toEqual(expect.any(Function));
  expect(ajv.getSchema("image-record")).toEqual(expect.any(Function));
});
