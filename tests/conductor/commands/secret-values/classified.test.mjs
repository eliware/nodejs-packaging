import { expect, test } from "@jest/globals";
import collectClassifiedSecretEntries from "../../../../src/conductor/commands/secret-values/classified.mjs";

test("collects classified secret entries and excludes ordinary settings", () => {
  expect(
    collectClassifiedSecretEntries({ API_TOKEN: "secret-token", NODE_ENV: "production" }),
  ).toEqual([["API_TOKEN", "secret-token"]]);
});
