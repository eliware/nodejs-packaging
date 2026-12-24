import { expect, test } from "@jest/globals";
import expandWebhookSecret from "../../../../src/conductor/commands/secret-values/webhook.mjs";

test("splits webhook URLs and removes empty values", () => {
  expect(
    expandWebhookSecret(
      "CONDUCTOR_DISCORD_WEBHOOK",
      " https://discord.example/first,https://discord.example/second,, ",
    ),
  ).toEqual(["https://discord.example/first", "https://discord.example/second"]);
});

test("keeps non-webhook secret values intact", () => {
  expect(expandWebhookSecret("API_TOKEN", "token-value")).toEqual(["token-value"]);
});
