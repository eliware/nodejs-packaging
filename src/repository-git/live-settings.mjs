import path from "node:path";

export default function liveRepositorySettings(env = process.env) {
  return {
    liveRepositoryRoot: env.NODEJS_LIVE_REPOSITORY_ROOT
      ? path.resolve(env.NODEJS_LIVE_REPOSITORY_ROOT)
      : null,
  };
}
