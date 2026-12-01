import createStreamOutput from "./stream-output.mjs";
import createRedactedOutputCallbacks from "./redacted-output/callbacks.mjs";

export default function createRedactedOutputHandlers(options) {
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;
  const streamOutput = createStreamOutput({ always: true, stdout, stderr });
  return {
    onStdout: streamOutput.onStdout,
    onStderr: streamOutput.onStderr,
    ...createRedactedOutputCallbacks(options, streamOutput),
  };
}
