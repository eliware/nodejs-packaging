import { expect, jest, test } from "@jest/globals";

const publish = jest.fn();
jest.unstable_mockModule("../../src/image/publish/entrypoint.mjs", () => ({ default: publish }));
const { default: loadImageBuildSettings } = await import("../../src/image/settings.mjs");

const targetReader = jest.fn().mockResolvedValue('{"image":"ghcr.io/eliware/nodejs"}');

test("loads target and repository settings for a build", async () => {
  const args = { has: jest.fn().mockReturnValue(false) };
  await expect(
    loadImageBuildSettings({
      root: "/project",
      args,
      version: "v27.0.0",
      readFileImpl: targetReader,
    }),
  ).resolves.toEqual({
    target: { image: "ghcr.io/eliware/nodejs" },
    repositoryRoot: "/var/eliware/nodejs-repository",
  });
});

test("runs latest publication from the settings path", async () => {
  const args = { has: jest.fn().mockReturnValue(true) };
  await expect(
    loadImageBuildSettings({
      root: "/project",
      args,
      version: "v27.0.0",
      env: { NODEJS_REPOSITORY_ROOT: "/repo" },
      readFileImpl: targetReader,
    }),
  ).resolves.toBeNull();
  expect(publish).toHaveBeenCalledWith({
    root: "/project",
    version: "v27.0.0",
    repository: "ghcr.io/eliware/nodejs",
    repositoryRoot: "/repo",
  });
});
