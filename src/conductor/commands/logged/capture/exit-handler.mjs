import logCapturedOutput from "../captured-output.mjs";
import formatExitDetail from "../exit-detail.mjs";

export default function createCaptureExitHandler(options, environment) {
  return async ({ code, stdout, stderr }) => {
    const safe = options.logPath
      ? await logCapturedOutput({
          file: options.logPath,
          name: options.logName,
          stdout,
          stderr,
          env: environment,
          quiet: options.quiet,
        })
      : { stdout, stderr };
    return formatExitDetail(code, safe.stdout, safe.stderr);
  };
}
