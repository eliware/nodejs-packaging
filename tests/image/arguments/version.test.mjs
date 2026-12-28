import { expect, test } from "@jest/globals";
import imageVersion from "../../../src/image/arguments/version.mjs";

test("accepts a stable Node.js 26 version", () => {
  expect(imageVersion(new Map([["version", "26.13.1"]]))).toBe("26.13.1");
});

test.each(["25.0.0", "", undefined])("rejects an invalid image version %s", (version) => {
  expect(() => imageVersion(new Map(version === undefined ? [] : [["version", version]]))).toThrow(
    "pass a stable Node.js 26 version with --version",
  );
});
