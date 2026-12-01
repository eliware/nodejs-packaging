import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import parseConductorMode from "./config/mode.mjs";

export default function createConductorConfig(argv, env, root) {
  const { dryRun } = parseConductorMode(argv);
  const stateRoot = path.resolve(
    env.NODEJS_CONDUCTOR_STATE_ROOT || "/var/lib/eliware/nodejs-packaging/conductor",
  );
  return {
    root: root || path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.."),
    repositoryRoot: path.resolve(env.NODEJS_REPOSITORY_ROOT || "/eliware/nodejs-repository"),
    repositoryUrl: (env.NODEJS_REPOSITORY_URL || "https://nodejs.eliware.org").replace(/\/$/, ""),
    baseImage: "quay.io/centos/centos:stream10",
    dryRun,
    stateRoot,
    lockPath: path.join(stateRoot, "lock"),
    runId: `${new Date().toISOString().replace(/[-:.TZ]/g, "")}-${randomUUID().slice(0, 8)}`,
  };
}
