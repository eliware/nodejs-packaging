import { expect, jest, test } from "@jest/globals";
import path from "node:path";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: conductorRepository } =
  await import("../../../src/conductor/runtime/repository.mjs");

async function createRepository() {
  const repositoryRoot = "/virtual/conductor-repository";
  await fs.mkdir(path.join(repositoryRoot, "metadata"), { recursive: true });
  await fs.writeFile(
    path.join(repositoryRoot, "metadata/catalog.json"),
    JSON.stringify({ stable: { latest: { node_version: "26.13.1", npm: { version: "12.2.3" } } } }),
  );
  const runCommand = jest.fn(async () => ({ code: 0 }));
  const runCommandCapture = jest.fn(async () => ({ code: 0, stdout: "", stderr: "" }));
  const repository = conductorRepository({
    repositoryRoot,
    baseImage: "quay.io/centos/centos:stream10",
    runCommand,
    runCommandCapture,
  });
  return { repository, runCommand, runCommandCapture, repositoryRoot };
}

test("wires the base image helper into the runtime repository", async () => {
  const { repository, runCommand, runCommandCapture } = await createRepository();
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

test("checks the local catalog for the published release", async () => {
  const { repository } = await createRepository();
  await expect(repository.waitForPublishedRelease("26.13.1", "12.2.3")).resolves.toBeUndefined();
});
