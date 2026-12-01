import { expect, test } from "@jest/globals";
import path from "node:path";
import resolveImageOutputPath from "../../src/image/output-path.mjs";

test("resolves the default image output directory", () => {
  expect(resolveImageOutputPath(new Map(), "/repository", "26.13.1")).toBe(
    path.join(path.resolve("/repository"), "artifacts/images/26.13.1"),
  );
});

test("uses an explicit image output directory", () => {
  expect(
    resolveImageOutputPath(new Map([["output", "/tmp/images"]]), "/repository", "26.13.1"),
  ).toBe(path.resolve("/tmp/images"));
});
