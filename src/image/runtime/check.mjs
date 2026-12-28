import verifyRuntimeResult from "./result.mjs";

export default function verifyImageRuntime({ runDocker, image, version, npmVersion }) {
  const checks = [
    ["node", `v${version}`],
    ["npm", npmVersion],
    ["npx", npmVersion],
  ];
  for (const [command, expectedVersion] of checks) {
    const result = runDocker(
      ["run", "--rm", "--entrypoint", command, image, "--version"],
      { encoding: "utf8" },
      false,
    );
    verifyRuntimeResult(command, result, expectedVersion);
  }
}
