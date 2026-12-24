export default function expandWebhookSecret(name, value) {
  if (!/(?:^|_)DISCORD_WEBHOOK$/u.test(name)) return [value];
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}
