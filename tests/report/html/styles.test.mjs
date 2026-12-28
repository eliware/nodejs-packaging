import { expect, test } from "@jest/globals";
import releaseCardStyles from "../../../src/report/html/styles.mjs";

test("applies the release status color to the stamp", () => {
  expect(releaseCardStyles("#55d68a")).toContain("border:3px solid #55d68a");
});
