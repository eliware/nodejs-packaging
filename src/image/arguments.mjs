import parseArguments from "../cli/arguments.mjs";
import imageVersion from "./arguments/version.mjs";
import imagePublication from "./arguments/publication.mjs";

export default function parseImageArguments(argv) {
  const args = parseArguments(argv, ["push", "defer-latest", "publish-latest"]);
  return { args, version: imageVersion(args), ...imagePublication(args) };
}
