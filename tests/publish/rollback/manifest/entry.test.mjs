import path from "node:path";
import { expect, test } from "@jest/globals";
import validateManifestEntry from "../../../../src/publish/rollback/manifest/entry.mjs";

const root = "/virtual/generation";
const hash = "a".repeat(64);

test("validates entry fields and returns a safe file path", () => {
  expect(validateManifestEntry(root, { path: "el10/node.rpm", sha256: hash, size: 4 })).toEqual({
    relative: "el10/node.rpm",
    file: path.resolve(root, "el10/node.rpm"),
    parentParts: ["el10"],
  });
});

test.each([
  null,
  { path: 4, sha256: hash, size: 4 },
  { path: "", sha256: hash, size: 4 },
  { path: "file.rpm", sha256: 4, size: 4 },
  { path: "file.rpm", sha256: "invalid", size: 4 },
  { path: "file.rpm", sha256: hash, size: "4" },
  { path: "file.rpm", sha256: hash, size: -1 },
  { path: "/outside", sha256: hash, size: 4 },
  { path: "../outside", sha256: hash, size: 4 },
  { path: "dir/../outside", sha256: hash, size: 4 },
  { path: "dir\\..\\outside", sha256: hash, size: 4 },
  { path: "..", sha256: hash, size: 4 },
])("rejects invalid entry %o", (entry) => {
  expect(() => validateManifestEntry(root, entry)).toThrow(
    "generation manifest contains an invalid file entry",
  );
});
