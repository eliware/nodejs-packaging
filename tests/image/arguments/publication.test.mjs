import { expect, test } from "@jest/globals";
import imagePublication from "../../../src/image/arguments/publication.mjs";

test("derives the image push flag", () => {
  expect(imagePublication(new Map([["push", true]]))).toEqual({ pushImage: true });
  expect(imagePublication(new Map())).toEqual({ pushImage: false });
});
