import runProcessLifecycle from "./process/lifecycle.mjs";

export default function runProcess(command, args, options) {
  return runProcessLifecycle(command, args, options);
}
