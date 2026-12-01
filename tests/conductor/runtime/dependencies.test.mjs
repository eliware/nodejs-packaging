import { expect, jest, test } from "@jest/globals";

const hasDiscordWebhook = jest.fn();
const notifyConductor = jest.fn();
const commands = { run: jest.fn() };
const discordNotifierModule = jest.fn(() => ({ hasDiscordWebhook, notifyConductor }));
const conductorCommandsModule = jest.fn(() => commands);
jest.unstable_mockModule("../../../src/discord-notifier.mjs", () => ({
  default: discordNotifierModule,
}));
jest.unstable_mockModule("../../../src/conductor/commands.mjs", () => ({
  default: conductorCommandsModule,
}));
const { default: createConductorDependencies } =
  await import("../../../src/conductor/runtime/dependencies.mjs");

test("composes notifier and command dependencies", () => {
  expect(createConductorDependencies()).toEqual({ hasDiscordWebhook, notifyConductor, commands });
  expect(discordNotifierModule).toHaveBeenCalled();
  expect(conductorCommandsModule).toHaveBeenCalled();
});
