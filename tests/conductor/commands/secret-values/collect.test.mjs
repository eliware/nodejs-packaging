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

test("collects each URL from a comma-delimited Discord webhook setting", () => {
  expect(
    collectSecretValues({
      CONDUCTOR_DISCORD_WEBHOOK:
        "https://discord.example/webhook/first, https://discord.example/webhook/second,,",
    }),
  ).toEqual(["https://discord.example/webhook/first", "https://discord.example/webhook/second"]);
});
