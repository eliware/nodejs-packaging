import { expect, test } from "@jest/globals";
import validateNpmMetadata from "../../../src/discover/npm/metadata.mjs";

const metadata = {
  version: "12.2.3",
  dist: { tarball: "https://registry.npmjs.org/npm.tgz", integrity: "sha512-abc==" },
};

test("builds the verified npm archive record", () => {
  expect(validateNpmMetadata("latest", metadata)).toEqual({
    version: "12.2.3",
    file: "npm-12.2.3.tgz",
    url: metadata.dist.tarball,
    integrity: metadata.dist.integrity,
  });
});

test("rejects mismatched and unsupported npm versions", () => {
  expect(() => validateNpmMetadata("12.2.2", metadata)).toThrow("returned 12.2.3");
  for (const version of ["11.9.0", "12.0", "next", undefined])
    expect(() => validateNpmMetadata("latest", { ...metadata, version })).toThrow(
      "latest npm version must be 12.0.0 or later",
    );
});

test("requires a trusted HTTPS archive and SHA-512 integrity", () => {
  expect(() =>
    validateNpmMetadata("latest", {
      ...metadata,
      dist: { ...metadata.dist, tarball: "http://registry.npmjs.org/npm.tgz" },
    }),
  ).toThrow("untrusted archive URL");
  expect(() =>
    validateNpmMetadata("latest", { ...metadata, dist: { tarball: "not a URL" } }),
  ).toThrow();
  expect(() => validateNpmMetadata("latest", { ...metadata, dist: undefined })).toThrow();
  expect(() =>
    validateNpmMetadata("latest", { ...metadata, dist: { tarball: metadata.dist.tarball } }),
  ).toThrow("SHA-512 integrity");
});
