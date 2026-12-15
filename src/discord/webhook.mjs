function getWebhookUrl(env = process.env) {
  return env.CONDUCTOR_DISCORD_WEBHOOK || env.DISCORD_WEBHOOK || "";
}

function hasDiscordWebhook(env = process.env) {
  return Boolean(getWebhookUrl(env));
}

export default function webhookApi() {
  return { getWebhookUrl, hasDiscordWebhook };
}
