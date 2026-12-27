import { expect, test } from "@jest/globals";
import validateNpmArchive from "../../../src/discover/npm/archive.mjs";

test("accepts a trusted HTTPS archive and SHA-512 integrity", () => {
  expect(
    validateNpmArchive({
      tarball: "https://registry.npmjs.org/npm.tgz",
      integrity: "sha512-abc==",
    }),
  ).toEqual({
    url: "https://registry.npmjs.org/npm.tgz",
    integrity: "sha512-abc==",
  });
});

test("rejects untrusted URLs and missing integrity", () => {
  expect(() =>
    validateNpmArchive({ tarball: "http://registry.npmjs.org/npm.tgz", integrity: "sha512-a" }),
  ).toThrow("untrusted archive URL");
  expect(() => validateNpmArchive({ tarball: "not a URL", integrity: "sha512-a" })).toThrow();
  expect(() => validateNpmArchive(undefined)).toThrow();
  expect(() => validateNpmArchive({ tarball: "https://registry.npmjs.org/npm.tgz" })).toThrow(
    "SHA-512 integrity",
  );
});
