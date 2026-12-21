import { execFileSync } from "node:child_process";

export default function createBaseImageCommands(runDocker) {
  return {
    runCommand: async (_command, args) => runDocker(args, { stdio: "inherit" }),
    runCommandCapture: async (command, args) =>
      command === "skopeo"
        ? { stdout: execFileSync("skopeo", args, { encoding: "utf8" }) }
        : runDocker(args, { encoding: "utf8" }),
  };
}
