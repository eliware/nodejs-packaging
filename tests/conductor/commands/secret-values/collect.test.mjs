import { expect, test } from "@jest/globals";
import collectSecretValues from "../../../../src/conductor/commands/secret-values/collect.mjs";

test("collects secret environment values and excludes ordinary settings", () => {
  expect(
    collectSecretValues({
      DISCORD_WEBHOOK: "https://discord.example/webhook/secret",
      API_TOKEN: "token-value",
      NODE_ENV: "production",
      EMPTY_SECRET: "",
    }),
  ).toEqual(["https://discord.example/webhook/secret", "token-value"]);
});

test("combines classified values with split Discord webhook values", () => {
  expect(
    collectSecretValues({
      CONDUCTOR_DISCORD_WEBHOOK:
        "https://discord.example/webhook/first, https://discord.example/webhook/second,,",
      API_TOKEN: "token-value",
      NODE_ENV: "production",
    }),
  ).toEqual([
    "https://discord.example/webhook/first",
    "https://discord.example/webhook/second",
    "token-value",
  ]);
});
