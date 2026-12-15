import { test } from "@jest/globals";
import webhookApi from "../../src/discord/webhook.mjs";

const { getWebhookUrl, hasDiscordWebhook } = webhookApi();

test("prefers the conductor webhook setting and supports the fallback", () => {
  expect(
    getWebhookUrl({
      CONDUCTOR_DISCORD_WEBHOOK: "https://example.test/hook",
      DISCORD_WEBHOOK: "fallback",
    }),
  ).toBe("https://example.test/hook");
  expect(getWebhookUrl({ DISCORD_WEBHOOK: "fallback" })).toBe("fallback");
  expect(hasDiscordWebhook({ DISCORD_WEBHOOK: "https://example.test/hook" })).toBe(true);
  expect(hasDiscordWebhook({})).toBe(false);
});

test("uses the process environment by default", () => {
  const previous = process.env.DISCORD_WEBHOOK;
  process.env.DISCORD_WEBHOOK = "https://example.test/default";
  try {
    expect(getWebhookUrl()).toBe("https://example.test/default");
    expect(hasDiscordWebhook()).toBe(true);
  } finally {
    if (previous === undefined) delete process.env.DISCORD_WEBHOOK;
    else process.env.DISCORD_WEBHOOK = previous;
  }
});
