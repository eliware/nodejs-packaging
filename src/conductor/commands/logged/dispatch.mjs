import runCommand from "../run.mjs";
import runLoggedCommand from "./run.mjs";

export default function dispatchCommand(command, args, options = {}) {
  return options.logPath
    ? runLoggedCommand(command, args, options)
    : runCommand(command, args, options);
}
