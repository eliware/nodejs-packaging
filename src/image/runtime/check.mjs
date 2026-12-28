import verifyRuntimeCommand from "./command.mjs";

export default function verifyImageRuntime({ runDocker, image, version, npmVersion }) {
  verifyRuntimeCommand(runDocker, image, "node", `v${version}`);
  for (const command of ["npm", "npx"]) verifyRuntimeCommand(runDocker, image, command, npmVersion);
}
