import { expect, jest, test } from "@jest/globals";
const buildWithBuildkit = jest.fn(async () => {});
const createBuildkit = jest.fn(() => ({ buildWithBuildkit }));
jest.unstable_mockModule("../../../src/image/buildkit.mjs", () => ({ default: createBuildkit }));
const { default: buildBuildkitBackend } = await import("../../../src/image/backend/buildkit.mjs");

test("delegates image building to BuildKit", async () => {
  const input = { version: "26.15.1", pushImage: true, baseDigest: "sha256:abc" };
  await buildBuildkitBackend(input);
  expect(createBuildkit).toHaveBeenCalledTimes(1);
  expect(buildWithBuildkit).toHaveBeenCalledWith(input);
});
