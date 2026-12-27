import { expect, test } from "@jest/globals";
import collectWebhookSecretValues from "../../../../src/conductor/commands/secret-values/webhook.mjs";

test("splits webhook URLs and removes empty values", () => {
  expect(
    collectWebhookSecretValues([
      [
        "CONDUCTOR_DISCORD_WEBHOOK",
        " https://discord.example/first,https://discord.example/second,, ",
      ],
      ["API_TOKEN", "token-value"],
    ]),
  ).toEqual(["https://discord.example/first", "https://discord.example/second", "token-value"]);
});

test("keeps non-webhook secret values intact", () => {
  expect(collectWebhookSecretValues([["API_TOKEN", "token-value"]])).toEqual(["token-value"]);
});
