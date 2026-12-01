import writeRedactedCommandOutput from "./output.mjs";

export default function createRedactedOutputHandlers(options) {
  const env = options.env || process.env;
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;
  return {
    onStdout: () => {},
    onStderr: () => {},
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
      stdout.write(safe.stdout);
      stderr.write(safe.stderr);
      return "";
    },
  };
}
