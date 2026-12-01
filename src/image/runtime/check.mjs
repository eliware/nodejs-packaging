import verifyRuntimeResult from "./result.mjs";

export default function verifyImageRuntime({ runDocker, image, version, npmVersion }) {
  const node = runDocker(
    ["run", "--rm", "--entrypoint", "node", image, "--version"],
    { encoding: "utf8" },
    false,
  );
  verifyRuntimeResult("node", node, `v${version}`);
  for (const command of ["npm", "npx"]) {
    const check = runDocker(
      ["run", "--rm", "--entrypoint", command, image, "--version"],
      { encoding: "utf8" },
      false,
    );
    verifyRuntimeResult(command, check, npmVersion);
  }
}
