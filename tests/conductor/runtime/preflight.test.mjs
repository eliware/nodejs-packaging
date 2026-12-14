import { expect, test } from "@jest/globals";
import validateConductorPreflight from "../../../src/conductor/runtime/preflight.mjs";

test("requires a webhook for wet runs but not for dry runs", async () => {
  await expect(
    validateConductorPreflight({ dryRun: false, hasDiscordWebhook: () => false }),
  ).rejects.toThrow("DISCORD_WEBHOOK is not configured");
  await expect(
    validateConductorPreflight({ dryRun: false, hasDiscordWebhook: () => true }),
  ).resolves.toBeUndefined();
  await expect(
    validateConductorPreflight({ dryRun: true, hasDiscordWebhook: () => false }),
  ).resolves.toBeUndefined();
});
