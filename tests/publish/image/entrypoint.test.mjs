import { expect, jest, test } from "@jest/globals";

const loadInput = jest.fn();
const publish = jest.fn();
jest.unstable_mockModule("../../../src/publish/image/input.mjs", () => ({ default: loadInput }));
jest.unstable_mockModule("../../../src/publish/image/record.mjs", () => ({ default: publish }));
const { default: main } = await import("../../../src/publish/image/entrypoint.mjs");

test("loads publication input and passes it to the generation coordinator", async () => {
  const input = { image: { digest: "sha256:test" } };
  const dependencies = { env: { NODEJS_REPOSITORY_ROOT: "/repo" } };
  loadInput.mockResolvedValue(input);
  await main(["record.json"], dependencies);
  expect(loadInput).toHaveBeenCalledWith(["record.json"], dependencies.env);
  expect(publish).toHaveBeenCalledWith(input, dependencies);
});
