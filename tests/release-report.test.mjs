import { expect, test } from "@jest/globals";
import releaseReport from "../src/release-report.mjs";

test("exports the release report function", () => {
  expect(releaseReport).toEqual(expect.any(Function));
});
