import redactCommandOutput from "../redact.mjs";

export default function redactCapturedResult(result, env) {
  return {
    ...result,
    stdout: redactCommandOutput(result.stdout, env),
    stderr: redactCommandOutput(result.stderr, env),
  };
}
