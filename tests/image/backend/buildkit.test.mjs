import { expect, jest, test } from "@jest/globals";
const buildWithBuildkit = jest.fn(async () => {});
jest.unstable_mockModule("../../../src/image/buildkit.mjs", () => ({ default: buildWithBuildkit }));
const { default: buildBuildkitBackend } = await import("../../../src/image/backend/buildkit.mjs");

test("delegates image building to BuildKit", async () => {
  const input = { version: "26.15.1", pushImage: true, baseDigest: "sha256:abc" };
  await buildBuildkitBackend(input);
  expect(buildWithBuildkit).toHaveBeenCalledWith(input);
});
