export default function collectWebhookSecretValues(entries) {
  return entries.flatMap(([name, value]) => {
    if (!/(?:^|_)DISCORD_WEBHOOK$/u.test(name)) return [value];
    return value
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
  });
}
