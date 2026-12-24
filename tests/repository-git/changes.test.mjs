import { expect, test } from "@jest/globals";
import hasRepositoryChanges from "../../src/repository-git/changes.mjs";

test("detects changed publication paths", () => {
  expect(hasRepositoryChanges("")).toBe(false);
  expect(hasRepositoryChanges("  \n")).toBe(false);
  expect(hasRepositoryChanges(" M metadata/catalog.json\n")).toBe(true);
});
