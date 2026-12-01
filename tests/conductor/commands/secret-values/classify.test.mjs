import { expect, test } from "@jest/globals";
import isSecretValue from "../../../../src/conductor/commands/secret-values/classify.mjs";

test("classifies values by secret environment variable names", () => {
  expect(isSecretValue("API_KEY", "secret-value")).toBe(true);
  expect(isSecretValue("NORMAL", "ordinary-value")).toBe(false);
});
