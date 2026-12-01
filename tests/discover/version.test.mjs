import { expect, test } from "@jest/globals";
import versionTools from "../../src/discover/version.mjs";

const { compareReleaseVersions, parseReleaseVersion } = versionTools();

test("parses stable Node.js 26 release versions", () => {
  expect(parseReleaseVersion("v26.13.1")).toEqual([26, 13, 1]);
  expect(parseReleaseVersion("v26.13.1-rc1")).toBeNull();
  expect(parseReleaseVersion("v27.0.0")).toBeNull();
});

test("compares numeric version components", () => {
  expect(compareReleaseVersions([26, 13, 1], [26, 13, 0])).toBe(1);
  expect(compareReleaseVersions([26, 12, 9], [26, 13, 0])).toBeLessThan(0);
  expect(compareReleaseVersions([26, 13, 1], [26, 13, 1])).toBe(0);
});
