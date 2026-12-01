export default function verifyRuntimeResult(command, result, expectedVersion) {
  const name = command === "node" ? "image" : command;
  if (result.status !== 0 || result.stdout.trim() !== expectedVersion)
    throw new Error(`${name} runtime check failed: ${result.stderr || result.stdout}`);
}
