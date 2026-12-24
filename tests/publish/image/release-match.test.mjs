import { expect, test } from "@jest/globals";
import validateImageReleaseMatch from "../../../src/publish/image/release-match.mjs";

test("accepts an image that matches the stable release", () => {
  expect(() =>
    validateImageReleaseMatch(
      { source_release: "26.13.1", rpm_sha256: "rpm", repository_generation: "generation" },
      {
        stable: {
          latest: {
            node_version: "26.13.1",
            package: { sha256: "rpm" },
            generation_id: "generation",
          },
        },
      },
    ),
  ).not.toThrow();
});

test("rejects an image that differs from the stable release", () => {
  expect(() =>
    validateImageReleaseMatch(
      { source_release: "26.13.0", rpm_sha256: "rpm", repository_generation: "generation" },
      {
        stable: {
          latest: {
            node_version: "26.13.1",
            package: { sha256: "rpm" },
            generation_id: "generation",
          },
        },
      },
    ),
  ).toThrow("image inputs do not match the published stable RPM generation");
});

test.each([
  { rpm_sha256: "other", repository_generation: "generation" },
  { rpm_sha256: "rpm", repository_generation: "other" },
])("rejects image records with mismatched RPM inputs: %o", (overrides) => {
  expect(() =>
    validateImageReleaseMatch(
      {
        source_release: "26.13.1",
        rpm_sha256: "rpm",
        repository_generation: "generation",
        ...overrides,
      },
      {
        stable: {
          latest: {
            node_version: "26.13.1",
            package: { sha256: "rpm" },
            generation_id: "generation",
          },
        },
      },
    ),
  ).toThrow("image inputs do not match the published stable RPM generation");
});
