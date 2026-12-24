import { test } from "@jest/globals";
import webhookApi from "../../src/discord/webhook.mjs";

const { getWebhookUrls, hasDiscordWebhook } = webhookApi();

test("prefers the conductor webhook setting and supports one fallback URL", () => {
  expect(
    getWebhookUrls({
      CONDUCTOR_DISCORD_WEBHOOK: "https://example.test/hook",
      DISCORD_WEBHOOK: "fallback",
    }),
  ).toEqual(["https://example.test/hook"]);
  expect(getWebhookUrls({ DISCORD_WEBHOOK: "fallback" })).toEqual(["fallback"]);
  expect(hasDiscordWebhook({ DISCORD_WEBHOOK: "https://example.test/hook" })).toBe(true);
  expect(hasDiscordWebhook({})).toBe(false);
});

test("trims, skips empty entries, and deduplicates webhook URLs", () => {
  expect(
    getWebhookUrls({
      CONDUCTOR_DISCORD_WEBHOOK:
        " https://example.test/one, ,https://example.test/two, https://example.test/one ",
    }),
  ).toEqual(["https://example.test/one", "https://example.test/two"]);
  expect(
    getWebhookUrls({ CONDUCTOR_DISCORD_WEBHOOK: " , , ", DISCORD_WEBHOOK: "fallback" }),
  ).toEqual(["fallback"]);
  expect(getWebhookUrls({ CONDUCTOR_DISCORD_WEBHOOK: 42, DISCORD_WEBHOOK: "fallback" })).toEqual([
    "fallback",
  ]);
  expect(getWebhookUrls({ CONDUCTOR_DISCORD_WEBHOOK: " , , " })).toEqual([]);
});

test("uses the process environment by default", () => {
  const previous = process.env.DISCORD_WEBHOOK;
  const conductorPrevious = process.env.CONDUCTOR_DISCORD_WEBHOOK;
  process.env.DISCORD_WEBHOOK = "https://example.test/default";
  try {
    expect(getWebhookUrls()).toEqual(["https://example.test/default"]);
    expect(hasDiscordWebhook()).toBe(true);
  } finally {
    if (previous === undefined) delete process.env.DISCORD_WEBHOOK;
    else process.env.DISCORD_WEBHOOK = previous;
    if (conductorPrevious === undefined) delete process.env.CONDUCTOR_DISCORD_WEBHOOK;
    else process.env.CONDUCTOR_DISCORD_WEBHOOK = conductorPrevious;
  }
});
