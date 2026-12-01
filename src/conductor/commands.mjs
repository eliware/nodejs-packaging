import runCommand from "./commands/logged/dispatch.mjs";
import runCommandCapture from "./commands/capture.mjs";

export default function conductorCommandsModule() {
  return { runCommand, runCommandCapture };
}
