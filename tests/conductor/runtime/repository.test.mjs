import { expect, jest, test } from "@jest/globals";
import conductorRepository from "../../../src/conductor/runtime/repository.mjs";

function createRepository() {
  const runCommand = jest.fn(async () => ({ code: 0 }));
  const runCommandCapture = jest.fn(async () => ({ code: 0, stdout: "", stderr: "" }));
  const repository = conductorRepository({
    repositoryUrl: "https://nodejs.eliware.org",
    baseImage: "quay.io/centos/centos:stream10",
    runCommand,
    runCommandCapture,
  });
  return { repository, runCommand, runCommandCapture };
}

test("wires the base image helper into the runtime repository", async () => {
  const { repository, runCommand, runCommandCapture } = createRepository();
  const digest = `quay.io/centos/centos@sha256:${"a".repeat(64)}`;
  runCommandCapture.mockResolvedValueOnce({
    stdout: JSON.stringify([{ RepoDigests: [digest] }]),
  });
  await expect(repository.getBaseImageDigest()).resolves.toBe(digest);
  expect(runCommand).toHaveBeenCalledWith("docker", ["pull", "quay.io/centos/centos:stream10"]);
  expect(runCommandCapture).toHaveBeenCalledWith(
    "docker",
    ["image", "inspect", "quay.io/centos/centos:stream10"],
    { quiet: true },
  );
});

test("composes release polling with repository JSON requests", async () => {
  const { repository } = createRepository();
  const originalFetch = globalThis.fetch;
  try {
    globalThis.fetch = jest.fn(async () => ({
      ok: true,
      json: async () => ({
        stable: { latest: { node_version: "26.13.1", npm: { version: "12.2.3" } } },
      }),
    }));
    await expect(repository.waitForPublishedRelease("26.13.1", "12.2.3")).resolves.toBeUndefined();
  } finally {
    globalThis.fetch = originalFetch;
  }
});
