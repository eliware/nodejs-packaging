function parseWebhookUrls(configured) {
  if (typeof configured !== "string") return [];
  return [
    ...new Set(
      configured
        .split(",")
        .map((url) => url.trim())
        .filter(Boolean),
    ),
  ];
}

function getWebhookUrls(env = process.env) {
  const primary = parseWebhookUrls(env.CONDUCTOR_DISCORD_WEBHOOK);
  return primary.length > 0 ? primary : parseWebhookUrls(env.DISCORD_WEBHOOK);
}

function hasDiscordWebhook(env = process.env) {
  return getWebhookUrls(env).length > 0;
}

export default function webhookApi() {
  return { getWebhookUrls, hasDiscordWebhook };
}
