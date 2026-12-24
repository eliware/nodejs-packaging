import path from "node:path";
import { expect, test } from "@jest/globals";
import resolveProjectRoot from "../../src/prepare/root-path.mjs";

test("resolves the project root from a module URL", () => {
  expect(resolveProjectRoot("file:///virtual/project/src/prepare-release.mjs")).toBe(
    path.resolve("/virtual/project"),
  );
});
