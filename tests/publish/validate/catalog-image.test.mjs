import { expect, jest, test } from "@jest/globals";
import validateCatalogImage from "../../../src/publish/validate/catalog-image.mjs";

test("loads the catalog and validates its image record", async () => {
  const readFileImpl = jest.fn().mockResolvedValue('{"images":[]}');
  const validator = jest.fn().mockReturnValue(true);
  const ajv = { errorsText: jest.fn() };
  await expect(
    validateCatalogImage({ root: "/repo", validator, ajv, readFileImpl }),
  ).resolves.toBeNull();
  expect(readFileImpl).toHaveBeenCalledWith("/repo/metadata/catalog.json", "utf8");
});
