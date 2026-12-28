import { expect, test } from "@jest/globals";
import releaseIndexUrl from "../../../src/discover/release/url.mjs";

test("uses the official Node.js release index", () => {
  expect(releaseIndexUrl).toBe("https://nodejs.org/dist/index.json");
});
