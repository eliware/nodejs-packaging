import createCommandEnvironment from "./options/environment.mjs";
import createCommandLogOptions from "./options/log-options.mjs";

export default function createConductorCommandOptions(root, runId) {
  return {
    logOptions: createCommandLogOptions(root, runId),
    runEnvironment: createCommandEnvironment(root, runId),
  };
}
