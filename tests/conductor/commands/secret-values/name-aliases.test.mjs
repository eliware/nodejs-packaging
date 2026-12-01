import { expect, test } from "@jest/globals";
import createSecretAliases from "../../../../src/conductor/commands/secret-values/name-aliases.mjs";

test("creates distinct aliases from a secret environment name", () => {
  expect(createSecretAliases("API-KEY")).toEqual(["API-KEY", "APIKEY", "KEY"]);
  expect(createSecretAliases("TOKEN")).toEqual(["TOKEN"]);
});
