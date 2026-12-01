import { expect, test } from "@jest/globals";
import validateImageReleaseMatch from "../../../src/publish/image/release-match.mjs";

test("accepts an image that matches the stable release", () => {
  expect(() =>
    validateImageReleaseMatch(
      { source_release: "26.13.1" },
      { stable: { latest: { node_version: "26.13.1" } } },
    ),
  ).not.toThrow();
});

test("rejects an image that differs from the stable release", () => {
  expect(() =>
    validateImageReleaseMatch(
      { source_release: "26.13.0" },
      { stable: { latest: { node_version: "26.13.1" } } },
    ),
  ).toThrow("image release does not match the published stable RPM");
});
