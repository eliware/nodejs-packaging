import discordNotifierModule from "../../discord-notifier.mjs";
import conductorCommandsModule from "../commands.mjs";

export default function createConductorDependencies() {
  return {
    ...discordNotifierModule(),
    commands: conductorCommandsModule(),
  };
}
