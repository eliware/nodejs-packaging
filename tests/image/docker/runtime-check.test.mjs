import { expect, jest, test } from "@jest/globals";

const check = jest.fn();
jest.unstable_mockModule("../../../src/image/runtime/check.mjs", () => ({ default: check }));
const { default: verifyBuiltImage } = await import("../../../src/image/docker/runtime-check.mjs");

test("runs runtime checks for the built image", () => {
  const input = { image: "image:26.13.1", version: "26.13.1" };
  verifyBuiltImage(input);
  expect(check).toHaveBeenCalledWith(input);
});
