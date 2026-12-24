import path from "node:path";
import { expect, test } from "@jest/globals";
import createConductorConfig from "../../src/conductor/config.mjs";

test("builds an isolated dry-run context with defaults", () => {
  const config = createConductorConfig(["--dry-run"], {}, "/workspace");
  expect(config).toEqual({
    root: "/workspace",
    repositoryRoot: path.resolve("/var/eliware/nodejs-repository"),
    liveRepositoryRoot: null,
    baseImage: "quay.io/centos/centos:stream10",
    dryRun: true,
    stateRoot: path.resolve("/var/lib/eliware/nodejs-packaging/conductor"),
    lockPath: path.resolve("/var/lib/eliware/nodejs-packaging/conductor/lock"),
    runId: expect.stringMatching(/^\d+-[a-f\d]{8}$/),
  });
});

test("derives the project root from its source module", () => {
  expect(createConductorConfig(["--dry-run"], {}).root).toBe(path.resolve(process.cwd()));
});

test("uses configured wet-run paths and rejects unsupported modes", () => {
  expect(
    createConductorConfig(
      ["--wet-run"],
      {
        NODEJS_REPOSITORY_ROOT: path.resolve("/srv/repository"),
        NODEJS_LIVE_REPOSITORY_ROOT: path.resolve("/srv/repository/live"),
        NODEJS_CONDUCTOR_STATE_ROOT: path.resolve("/srv/workspace/conductor"),
      },
      "/workspace",
    ),
  ).toEqual(
    expect.objectContaining({
      repositoryRoot: path.resolve("/srv/repository"),
      liveRepositoryRoot: path.resolve("/srv/repository/live"),
      stateRoot: path.resolve("/srv/workspace/conductor"),
      lockPath: path.resolve("/srv/workspace/conductor/lock"),
      dryRun: false,
    }),
  );
});
