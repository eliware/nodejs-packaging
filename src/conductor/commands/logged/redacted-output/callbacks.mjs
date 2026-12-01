import writeRedactedCommandOutput from "../output.mjs";

export default function createRedactedOutputCallbacks(options, streamOutput) {
  const env = options.env || process.env;
  return {
    onError: async () => {
      await writeRedactedCommandOutput({
        file: options.logPath,
        name: options.logName,
        stderr: "command could not start",
        env,
      });
    },
    onExit: async ({ stdout, stderr }) => {
      const safe = await writeRedactedCommandOutput({
        file: options.logPath,
        name: options.logName,
        stdout,
        stderr,
        env,
      });
      streamOutput.onStdout(safe.stdout);
      streamOutput.onStderr(safe.stderr);
      return "";
    },
  };
}
