import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";
import imageDockerFixture from "../../../test-fixtures/image-docker.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
const spawnSync = jest.fn();
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:child_process", () => ({ spawnSync, execFileSync: jest.fn() }));
jest.unstable_mockModule("../../../src/image/buildkit.mjs", () => ({ default: () => ({}) }));
const { default: main } = await import("../../../src/image/build.mjs");

const version = "26.13.1";
const registryDigest = `sha256:${"c".repeat(64)}`;
const baseDigest = `quay.io/centos/centos@sha256:${"d".repeat(64)}`;
const { successful: successfulDocker } = imageDockerFixture({
  spawnSync,
  baseDigest,
  version,
  registryDigest,
});
const repositoryRoot = path.join(process.cwd(), "test-repository-publish-latest");
const repository = "ghcr.io/eliware/centos10-node26";

async function setup(
  image = {
    repository,
    tag: version,
    digest: registryDigest,
    validation: "passed",
  },
) {
  await fs.mkdir(path.join(process.cwd(), "build-config"), { recursive: true });
  await fs.writeFile(
    path.join(process.cwd(), "build-config/target.json"),
    JSON.stringify({ image: repository }),
  );
  await fs.mkdir(path.join(repositoryRoot, "metadata"), { recursive: true });
  const catalog = {
    metadata_version: "0.1.0",
    node_major: 26,
    target: { architecture: "x86_64" },
    active_generation: "generation-1",
    stable: {
      latest: {
        node_version: version,
        generation_id: "generation-1",
        package: {
          name: "eliware-node26",
          sha256: "a".repeat(64),
          path: "el10/x86_64/stable/node.rpm",
        },
        image,
      },
    },
  };
  await fs.writeFile(path.join(repositoryRoot, "metadata/catalog.json"), JSON.stringify(catalog));
  await fs.writeFile(
    path.join(repositoryRoot, "metadata/active-generation.json"),
    JSON.stringify({ generation: "generation-1" }),
  );
  process.env.NODEJS_REPOSITORY_ROOT = repositoryRoot;
}

test("publishes latest from local catalog metadata without rebuilding", async () => {
  await setup();
  spawnSync.mockClear();
  successfulDocker();
  const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  try {
    await main(["--version", version, "--publish-latest"]);
    expect(spawnSync).toHaveBeenCalledWith(
      "docker",
      ["tag", `${repository}:${version}`, `${repository}:latest`],
      expect.any(Object),
    );
    expect(spawnSync).toHaveBeenCalledWith(
      "docker",
      ["push", `${repository}:latest`],
      expect.any(Object),
    );
    expect(spawnSync).not.toHaveBeenCalledWith(
      "docker",
      expect.arrayContaining(["build"]),
      expect.any(Object),
    );
  } finally {
    output.mockRestore();
    delete process.env.NODEJS_REPOSITORY_ROOT;
  }
});

test.each([
  [{ repository, tag: version, digest: null, validation: "passed" }],
  [{ repository, tag: version, digest: registryDigest, validation: "failed" }],
  [
    {
      repository: "ghcr.io/other/image",
      tag: version,
      digest: registryDigest,
      validation: "passed",
    },
  ],
])("rejects latest publication without matching published image evidence", async (image) => {
  await setup(image);
  await expect(main(["--version", version, "--publish-latest"])).rejects.toThrow(
    "local catalog does not contain a successful image publication",
  );
  delete process.env.NODEJS_REPOSITORY_ROOT;
});
