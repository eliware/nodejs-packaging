import path from "node:path";

export default function createConductorPaths(env) {
  const stateRoot = path.resolve(
    env.NODEJS_CONDUCTOR_STATE_ROOT || "/var/lib/eliware/nodejs-packaging/conductor",
  );
  return {
    repositoryRoot: path.resolve(env.NODEJS_REPOSITORY_ROOT || "/var/eliware/nodejs-repository"),
    liveRepositoryRoot: env.NODEJS_LIVE_REPOSITORY_ROOT
      ? path.resolve(env.NODEJS_LIVE_REPOSITORY_ROOT)
      : null,
    stateRoot,
    lockPath: path.join(stateRoot, "lock"),
  };
}
