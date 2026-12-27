import { expect, test } from "@jest/globals";
import validateManifestEntryFields from "../../../../src/publish/rollback/manifest/entry-fields.mjs";

const hash = "a".repeat(64);

test("returns the validated relative path", () => {
  expect(validateManifestEntryFields({ path: "el10/node.rpm", sha256: hash, size: 4 })).toBe(
    "el10/node.rpm",
  );
});

test.each([
  null,
  { path: 4, sha256: hash, size: 4 },
  { path: "", sha256: hash, size: 4 },
  { path: "file.rpm", sha256: 4, size: 4 },
  { path: "file.rpm", sha256: "invalid", size: 4 },
  { path: "file.rpm", sha256: hash, size: "4" },
  { path: "file.rpm", sha256: hash, size: -1 },
])("rejects invalid fields %o", (entry) => {
  expect(() => validateManifestEntryFields(entry)).toThrow(
    "generation manifest contains an invalid file entry",
  );
});
