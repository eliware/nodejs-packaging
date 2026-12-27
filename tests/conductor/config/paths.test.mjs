import path from "node:path";
import { expect, test } from "@jest/globals";
import createConductorPaths from "../../../src/conductor/config/paths.mjs";

test("resolves default conductor paths", () => {
  expect(createConductorPaths({})).toEqual({
    repositoryRoot: path.resolve("/var/eliware/nodejs-repository"),
    liveRepositoryRoot: null,
    stateRoot: path.resolve("/var/lib/eliware/nodejs-packaging/conductor"),
    lockPath: path.resolve("/var/lib/eliware/nodejs-packaging/conductor/lock"),
  });
});

test("resolves configured conductor paths", () => {
  expect(
    createConductorPaths({
      NODEJS_REPOSITORY_ROOT: "/srv/repository",
      NODEJS_LIVE_REPOSITORY_ROOT: "/srv/repository/live",
      NODEJS_CONDUCTOR_STATE_ROOT: "/srv/workspace/conductor",
    }),
  ).toEqual({
    repositoryRoot: path.resolve("/srv/repository"),
    liveRepositoryRoot: path.resolve("/srv/repository/live"),
    stateRoot: path.resolve("/srv/workspace/conductor"),
    lockPath: path.resolve("/srv/workspace/conductor/lock"),
  });
});
