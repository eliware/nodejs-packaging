import { expect, jest, test } from "@jest/globals";

const publishImage = jest.fn(async () => "published");
jest.unstable_mockModule("../../../src/image/publication.mjs", () => ({ default: publishImage }));
const { default: publishBuiltImage } = await import("../../../src/image/docker/publish.mjs");

test("runs image publication with its build metadata", async () => {
  const input = { image: "image:26.13.1", pushImage: true };
  await expect(publishBuiltImage(input)).resolves.toBe("published");
  expect(publishImage).toHaveBeenCalledWith(input);
});
