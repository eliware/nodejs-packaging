import { expect, test } from "@jest/globals";
import validateManifestEntryFields from "../../../../../src/publish/rollback/manifest/entry/fields.mjs";

const hash = "a".repeat(64);

test("returns fields from a valid manifest entry", () => {
  expect(validateManifestEntryFields({ path: "file.rpm", sha256: hash, size: 1 })).toBe("file.rpm");
});

test.each([null, { path: "", sha256: hash }, { path: "file", sha256: "bad" }])(
  "rejects invalid fields %o",
  (entry) => {
    expect(() => validateManifestEntryFields(entry)).toThrow(
      "generation manifest contains an invalid file entry",
    );
  },
);
