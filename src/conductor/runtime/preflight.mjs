export default async function validateConductorPreflight({ dryRun, hasDiscordWebhook }) {
  if (!dryRun && !hasDiscordWebhook())
    throw new Error("DISCORD_WEBHOOK is not configured in the conductor environment");
}
