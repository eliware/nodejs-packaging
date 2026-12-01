import formatProcessFailure from "./process-failure.mjs";

export default function createProcessFailure(options) {
  return new Error(
    formatProcessFailure({
      command: options.command,
      code: options.code,
      signal: options.signal,
      failureDetail: options.failureDetail,
      failureName: options.failureName,
    }),
  );
}
