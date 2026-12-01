import { expect, test } from "@jest/globals";
import filterSecretCandidates from "../../../../src/conductor/commands/secret-values/filter.mjs";

test("keeps only string values with enough characters to be secrets", () => {
  expect(
    filterSecretCandidates({ TOKEN: "123456", SHORT: "12345", COUNT: 123456, EMPTY: null }),
  ).toEqual([["TOKEN", "123456"]]);
});
