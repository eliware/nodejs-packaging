import parseArguments from "../cli/arguments.mjs";

export default function parseImageArguments(argv) {
  const args = parseArguments(argv, ["push", "defer-latest", "publish-latest"]);
  const version = args.get("version");
  if (!/^26\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || ""))
    throw new Error("pass a stable Node.js 26 version with --version");
  return { args, version, pushImage: args.has("push") };
}
