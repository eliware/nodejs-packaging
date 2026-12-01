export default function createStreamOutput(options = {}) {
  const stdout = options.stdout || process.stdout;
  const stderr = options.stderr || process.stderr;
  return {
    onStdout: (chunk) => {
      if (options.always || (!options.quiet && !options.logPath)) stdout.write(chunk);
    },
    onStderr: (chunk) => {
      if (options.always || (!options.quiet && !options.logPath)) stderr.write(chunk);
    },
  };
}
