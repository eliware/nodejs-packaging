import { expect, test } from "@jest/globals";
import findSecretValues from "../../../src/conductor/commands/secret-values.mjs";

test("finds secret environment values and ignores short or ordinary values", () => {
  expect(
    findSecretValues({
      API_KEY: "secret-value",
      SHORT_PASSWORD: "short",
      NORMAL: "ordinary",
      NUMBER_KEY: 42,
    }),
  ).toEqual(["secret-value"]);
});
