import { expect, test } from "@jest/globals";
import validateConductorPreflight from "../../../src/conductor/runtime/preflight.mjs";

test("requires a webhook for wet runs and validates the repository URL", () => {
  expect(() =>
    validateConductorPreflight({
      repositoryUrl: "https://nodejs.eliware.org",
      dryRun: false,
      hasDiscordWebhook: () => false,
    }),
  ).toThrow("DISCORD_WEBHOOK is not configured");
  expect(() =>
    validateConductorPreflight({
      repositoryUrl: "https://nodejs.eliware.org",
      dryRun: false,
      hasDiscordWebhook: () => true,
    }),
  ).not.toThrow();
  expect(() =>
    validateConductorPreflight({
      repositoryUrl: "http://nodejs.eliware.org",
      dryRun: true,
      hasDiscordWebhook: () => false,
    }),
  ).toThrow("NODEJS_REPOSITORY_URL must use HTTPS");
});
