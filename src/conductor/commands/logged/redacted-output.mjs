import writeRedactedCommandOutput from "./output.mjs";
import createStreamOutput from "./stream-output.mjs";

export default function createRedactedOutputHandlers(options) {
  const env = options.env || process.env;
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;
  const streamOutput = createStreamOutput({ always: true, stdout, stderr });
  return {
    onStdout: streamOutput.onStdout,
    onStderr: streamOutput.onStderr,
    onError: async (_error) => {
      await writeRedactedCommandOutput({
        file: options.logPath,
        name: options.logName,
        stderr: "command could not start",
        env,
      });
    },
    onExit: async ({ stdout: commandStdout, stderr: commandStderr }) => {
      const safe = await writeRedactedCommandOutput({
        file: options.logPath,
        name: options.logName,
        stdout: commandStdout,
        stderr: commandStderr,
        env,
      });
      streamOutput.onStdout(safe.stdout);
      streamOutput.onStderr(safe.stderr);
      return "";
    },
  };
}
