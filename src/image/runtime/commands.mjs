export default function createBaseImageCommands(runDocker) {
  return {
    runCommand: async (_command, args) => runDocker(args, { stdio: "inherit" }),
    runCommandCapture: async (_command, args) => runDocker(args, { encoding: "utf8" }),
  };
}
