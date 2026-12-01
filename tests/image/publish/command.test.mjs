import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";
import imageDockerFixture from "../../../test-fixtures/image-docker.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
const spawnSync = jest.fn();
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:child_process", () => ({ spawnSync }));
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

async function setup() {
  await fs.mkdir(path.join(process.cwd(), "build-config"), { recursive: true });
  await fs.writeFile(
    path.join(process.cwd(), "build-config/target.json"),
    JSON.stringify({ image: "ghcr.io/eliware/centos10-node26" }),
  );
  process.env.NODEJS_REPOSITORY_URL = "https://nodejs.eliware.org";
  globalThis.fetch = jest.fn(async () => {
    throw new Error("latest publication must not fetch the catalog");
  });
  await fs.mkdir(path.join(process.cwd(), "artifacts/images", version), { recursive: true });
}

test("publishes latest from a recorded image without rebuilding or fetching the catalog", async () => {
  await setup();
  spawnSync.mockClear();
  await fs.writeFile(
    path.join(process.cwd(), "artifacts/images", version, "image.json"),
    JSON.stringify({ published: true, digest: registryDigest }),
  );
  successfulDocker();
  const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  try {
    await main(["--version", version, "--publish-latest"]);
    expect(spawnSync).toHaveBeenCalledWith(
      "docker",
      [
        "tag",
        `ghcr.io/eliware/centos10-node26:${version}`,
        "ghcr.io/eliware/centos10-node26:latest",
      ],
      expect.any(Object),
    );
    expect(spawnSync).toHaveBeenCalledWith(
      "docker",
      ["push", "ghcr.io/eliware/centos10-node26:latest"],
      expect.any(Object),
    );
    expect(spawnSync).not.toHaveBeenCalledWith(
      "docker",
      expect.arrayContaining(["build"]),
      expect.any(Object),
    );
    expect(globalThis.fetch).not.toHaveBeenCalled();
  } finally {
    output.mockRestore();
    delete process.env.NODEJS_REPOSITORY_URL;
  }
});

test("rejects latest publication without a published image record", async () => {
  await setup();
  await fs.writeFile(
    path.join(process.cwd(), "artifacts/images", version, "image.json"),
    JSON.stringify({ published: false, digest: null }),
  );
  await expect(main(["--version", version, "--publish-latest"])).rejects.toThrow(
    "image record does not contain a successful publication",
  );
  delete process.env.NODEJS_REPOSITORY_URL;
});
