import { expect, test } from "@jest/globals";
import validateNpmVersion from "../../../src/discover/npm/version.mjs";

test("accepts a supported requested npm version", () => {
  expect(validateNpmVersion("12.2.3", "12.2.3")).toBe("12.2.3");
  expect(validateNpmVersion("latest", "12.2.3")).toBe("12.2.3");
});

test("rejects mismatched and unsupported npm versions", () => {
  expect(() => validateNpmVersion("12.2.2", "12.2.3")).toThrow("returned 12.2.3");
  for (const version of ["11.9.0", "12.0", "next", undefined])
    expect(() => validateNpmVersion("latest", version)).toThrow(
      "latest npm version must be 12.0.0 or later",
    );
});
