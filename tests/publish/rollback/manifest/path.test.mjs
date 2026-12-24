import path from "node:path";
import { expect, test } from "@jest/globals";
import resolveSafeManifestPath from "../../../../src/publish/rollback/manifest/path.mjs";

const root = "/virtual/generation";

test("resolves paths inside the generation", () => {
  expect(resolveSafeManifestPath(root, "el10/node.rpm")).toBe(path.resolve(root, "el10/node.rpm"));
  expect(resolveSafeManifestPath("virtual/generation", "el10/node.rpm")).toBe(
    path.resolve("virtual/generation/el10/node.rpm"),
  );
});

test.each(["/outside", "../outside", "dir/../outside", "..", "..\\outside", "C:\\outside"])(
  "rejects unsafe generation path %s",
  (relative) => {
    expect(() => resolveSafeManifestPath(root, relative)).toThrow(
      "generation manifest contains an invalid file entry",
    );
  },
);
