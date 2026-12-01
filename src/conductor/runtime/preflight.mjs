import validateConductorRepositoryUrl from "./repository-url.mjs";

export default function validateConductorPreflight({ repositoryUrl, dryRun, hasDiscordWebhook }) {
  if (!dryRun && !hasDiscordWebhook())
    throw new Error("DISCORD_WEBHOOK is not configured in the conductor environment");
  validateConductorRepositoryUrl(repositoryUrl, dryRun);
}
