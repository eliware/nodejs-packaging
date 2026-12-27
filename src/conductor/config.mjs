import path from "node:path";
import { fileURLToPath } from "node:url";
import parseConductorMode from "./config/mode.mjs";
import createConductorPaths from "./config/paths.mjs";
import createConductorRunId from "./config/run-id.mjs";

export default function createConductorConfig(argv, env, root) {
  const { dryRun } = parseConductorMode(argv);
  return {
    root: root || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."),
    ...createConductorPaths(env),
    baseImage: "quay.io/centos/centos:stream10",
    dryRun,
    runId: createConductorRunId(),
  };
}
