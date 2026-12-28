import verifyRuntimeResult from "./result.mjs";

export default function verifyRuntimeCommand(runDocker, image, command, expectedVersion) {
  const result = runDocker(
    ["run", "--rm", "--entrypoint", command, image, "--version"],
    { encoding: "utf8" },
    false,
  );
  verifyRuntimeResult(command, result, expectedVersion);
}
