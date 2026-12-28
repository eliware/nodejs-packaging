import { expect, jest, test } from "@jest/globals";

const publish = jest.fn();
jest.unstable_mockModule("../../../src/image/publish/command.mjs", () => ({ default: publish }));
const { default: publishLatestImage } = await import("../../../src/image/publish/entrypoint.mjs");

test("runs the latest image publication command", async () => {
  const input = {
    root: "/project",
    version: "v27.0.0",
    repository: "image",
    repositoryRoot: "/repo",
  };
  await publishLatestImage(input);
  expect(publish).toHaveBeenCalledWith(input);
});
