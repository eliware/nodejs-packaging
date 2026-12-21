import path from "node:path";
import { createHash } from "node:crypto";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../test-fixtures/memory-fs.mjs";
import imageDockerFixture from "../../test-fixtures/image-docker.mjs";
const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
const spawnSync = jest.fn();
const execFileSync = jest.fn();
const publishLatestImageCommand = jest.fn(async () => {});
const buildWithBuildkit = jest.fn(async () => {});
jest.unstable_mockModule("../../src/image/buildkit.mjs", () => ({
  default: () => ({ buildWithBuildkit }),
}));
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:child_process", () => ({ spawnSync, execFileSync }));
jest.unstable_mockModule("../../src/image/publish/command.mjs", () => ({
  default: publishLatestImageCommand,
}));
const { default: main } = await import("../../src/image/build.mjs");
const version = "26.13.1";
const sourceSha = "a".repeat(64);
const rpmSha = "b".repeat(64);
const registryDigest = `sha256:${"c".repeat(64)}`;
const baseDigest = `quay.io/centos/centos@sha256:${"d".repeat(64)}`;
const { scenario: dockerScenario, successful: successfulDocker } = imageDockerFixture({
  spawnSync,
  baseDigest,
  version,
  registryDigest,
});
const catalog = {
  metadata_version: "0.1.0",
  node_major: 26,
  target: { architecture: "x86_64" },
  stable: {
    latest: {
      node_version: version,
      source: { sha256: sourceSha },
      package: {
        name: "eliware-node26",
        sha256: rpmSha,
        path: "el10/x86_64/stable/node26.rpm",
      },
      npm: { version: "12.2.3" },
      generation_id: "generation-1",
    },
  },
  active_generation: "generation-1",
};
test("uses process arguments when no argument list is supplied", async () => {
  const argv = process.argv;
  process.argv = [process.execPath, "build-image.mjs", "--version", "25.0.0"];
  try {
    await expect(main()).rejects.toThrow("pass a stable Node.js 26 version with --version");
  } finally {
    process.argv = argv;
  }
});
async function setup(repositoryRoot = path.join(process.cwd(), "test-repository")) {
  const root = process.cwd();
  await fs.mkdir(path.join(root, "build-config"), { recursive: true });
  await fs.writeFile(
    path.join(root, "build-config/target.json"),
    JSON.stringify({ image: "ghcr.io/eliware/centos10-node26" }),
  );
  await fs.mkdir(path.join(repositoryRoot, "metadata"), { recursive: true });
  await fs.mkdir(path.join(repositoryRoot, "keys"), { recursive: true });
  await fs.mkdir(path.join(repositoryRoot, "el10/x86_64/stable"), { recursive: true });
  const rpmData = Buffer.from("rpm");
  catalog.stable.latest.package.sha256 = createHash("sha256").update(rpmData).digest("hex");
  await fs.writeFile(path.join(repositoryRoot, "metadata/catalog.json"), JSON.stringify(catalog));
  await fs.writeFile(
    path.join(repositoryRoot, "metadata/active-generation.json"),
    JSON.stringify({ generation: "generation-1" }),
  );
  await fs.writeFile(path.join(repositoryRoot, catalog.stable.latest.package.path), rpmData);
  await fs.writeFile(
    path.join(repositoryRoot, "keys/RPM-GPG-KEY-ELIWARE-NODEJS"),
    Buffer.from("public key"),
  );
  process.env.NODEJS_REPOSITORY_ROOT = repositoryRoot;
}
test("routes image builds through the configured BuildKit backend", async () => {
  await setup();
  const previous = process.env.NODEJS_IMAGE_BACKEND;
  process.env.NODEJS_IMAGE_BACKEND = "buildkit";
  execFileSync.mockReturnValue(`sha256:${"d".repeat(64)}`);
  try {
    await main(["--version", version, "--push", "--defer-latest"]);
    expect(execFileSync.mock.calls[0][0]).toBe("skopeo");
    expect(buildWithBuildkit).toHaveBeenCalledWith(
      expect.objectContaining({
        version,
        pushImage: true,
        deferLatest: true,
        baseDigest,
      }),
    );
  } finally {
    if (previous === undefined) delete process.env.NODEJS_IMAGE_BACKEND;
    else process.env.NODEJS_IMAGE_BACKEND = previous;
    delete process.env.NODEJS_REPOSITORY_ROOT;
  }
});
test.each([false, true])(
  "builds and smoke-checks the image with push enabled: %s",
  async (push) => {
    await setup();
    successfulDocker();
    const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
    try {
      await main(["--version", version, "--base-digest", baseDigest, ...(push ? ["--push"] : [])]);
      const record = JSON.parse(
        await fs.readFile(
          path.join(process.cwd(), "artifacts/images", version, "image.json"),
          "utf8",
        ),
      );
      expect(record).toEqual(
        expect.objectContaining({
          repository: "ghcr.io/eliware/centos10-node26",
          tag: version,
          base_image_digest: baseDigest,
          validation: "passed",
          digest: push ? registryDigest : null,
          published: push,
        }),
      );
      expect(spawnSync).toHaveBeenCalledWith(
        "docker",
        expect.arrayContaining([`REPOSITORY_GENERATION=generation-1`]),
        expect.any(Object),
      );
      expect(output).toHaveBeenCalled();
      if (push) {
        expect(spawnSync).toHaveBeenCalledWith(
          "docker",
          ["push", `ghcr.io/eliware/centos10-node26:${version}`],
          expect.any(Object),
        );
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
      } else {
        expect(spawnSync).not.toHaveBeenCalledWith(
          "docker",
          expect.arrayContaining(["push"]),
          expect.any(Object),
        );
      }
    } finally {
      output.mockRestore();
      delete process.env.NODEJS_REPOSITORY_ROOT;
    }
  },
);
test("rejects a changed base image and a Docker build failure", async () => {
  await setup();
  successfulDocker();
  await expect(main(["--version", version, "--base-digest", "old-digest"])).rejects.toThrow(
    "CentOS base image changed during the conductor run",
  );
  successfulDocker();
  spawnSync.mockImplementation((command, args) =>
    args[0] === "image" && args[2] === "quay.io/centos/centos:stream10"
      ? { status: 0, stdout: JSON.stringify([{ RepoDigests: [baseDigest] }]), stderr: "" }
      : args[0] === "build"
        ? { status: 1, stdout: "", stderr: "build failed" }
        : { status: 0, stdout: "", stderr: "" },
  );
  await expect(main(["--version", version])).rejects.toThrow("docker build exited with status 1");
  delete process.env.NODEJS_REPOSITORY_ROOT;
});
test("uses the default repository path and can refresh latest without a local RPM", async () => {
  const repositoryRoot = "/var/eliware/nodejs-repository";
  await setup(repositoryRoot);
  delete process.env.NODEJS_REPOSITORY_ROOT;
  successfulDocker();
  await main(["--version", version, "--publish-latest"]);
  expect(publishLatestImageCommand).toHaveBeenCalledWith({
    root: process.cwd(),
    version,
    repository: "ghcr.io/eliware/centos10-node26",
    repositoryRoot: path.resolve(repositoryRoot),
  });
  process.env.NODEJS_REPOSITORY_ROOT = path.join(process.cwd(), "test-repository");
});
test("builds from the default local repository path when no override is set", async () => {
  const repositoryRoot = "/var/eliware/nodejs-repository";
  await setup(repositoryRoot);
  delete process.env.NODEJS_REPOSITORY_ROOT;
  successfulDocker();
  const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  try {
    await main(["--version", version]);
  } finally {
    output.mockRestore();
    process.env.NODEJS_REPOSITORY_ROOT = path.join(process.cwd(), "test-repository");
  }
});
test("rejects missing published source checksums", async () => {
  await setup();
  delete catalog.stable.latest.source;
  await fs.writeFile(
    path.join(process.env.NODEJS_REPOSITORY_ROOT, "metadata/catalog.json"),
    JSON.stringify(catalog),
  );
  await expect(main(["--version", version])).rejects.toThrow(
    "local release does not provide a valid source checksum",
  );
  catalog.stable.latest.source = { sha256: sourceSha };
  delete process.env.NODEJS_REPOSITORY_ROOT;
});
test("rejects an RPM whose checksum differs from the active local catalog", async () => {
  await setup();
  successfulDocker();
  catalog.stable.latest.package.sha256 = "f".repeat(64);
  await fs.writeFile(
    path.join(process.env.NODEJS_REPOSITORY_ROOT, "metadata/catalog.json"),
    JSON.stringify(catalog),
  );
  await expect(main(["--version", version])).rejects.toThrow(
    "local RPM checksum does not match the active repository catalog",
  );
  delete process.env.NODEJS_REPOSITORY_ROOT;
});
test("reports Docker pull, digest, build, and runtime smoke-check failures", async () => {
  await setup();
  dockerScenario({ pull: { error: new Error("docker missing") } });
  await expect(main(["--version", version])).rejects.toThrow("docker missing");
  await setup();
  dockerScenario({ pull: { status: 1 } });
  await expect(main(["--version", version])).rejects.toThrow("docker pull exited with status 1");
  await setup();
  dockerScenario({ build: { error: new Error("builder missing") } });
  await expect(main(["--version", version])).rejects.toThrow("builder missing");
  delete process.env.NODEJS_REPOSITORY_ROOT;
});
test("reports registry push errors, failures, and missing digests", async () => {
  const stdout = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  const stderr = jest.spyOn(process.stderr, "write").mockImplementation(() => true);
  try {
    await setup();
    dockerScenario({ push: { error: new Error("push unavailable") } });
    await expect(main(["--version", version, "--push"])).rejects.toThrow("push unavailable");
    await setup();
    dockerScenario({ push: { status: 1, stdout: "upload output", stderr: "push failed" } });
    await expect(main(["--version", version, "--push"])).rejects.toThrow(
      "docker push exited with status 1",
    );
    expect(stdout).toHaveBeenCalledWith("upload output");
    expect(stderr).toHaveBeenCalledWith("push failed");
    await setup();
    dockerScenario({ push: { status: 0, stdout: "pushed", stderr: "" } });
    await expect(main(["--version", version, "--push"])).rejects.toThrow(
      "docker push completed without reporting an image digest",
    );
    await setup();
    dockerScenario({ push: { status: 0, stdout: "", stderr: `digest: ${registryDigest}` } });
    const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
    await main(["--version", version, "--push"]);
    expect(stderr).toHaveBeenCalledWith(`digest: ${registryDigest}`);
    output.mockRestore();
  } finally {
    stdout.mockRestore();
    stderr.mockRestore();
    delete process.env.NODEJS_REPOSITORY_ROOT;
  }
});
test("reports latest tagging failures and digest mismatches", async () => {
  const output = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  await setup();
  dockerScenario({ tag: { error: new Error("tag unavailable") } });
  await expect(main(["--version", version, "--push"])).rejects.toThrow("tag unavailable");
  await setup();
  dockerScenario({ tag: { status: 1 } });
  await expect(main(["--version", version, "--push"])).rejects.toThrow("status 1");
  await setup();
  dockerScenario({
    pushes: [
      { status: 0, stdout: `digest: ${registryDigest}\n` },
      { status: 0, stdout: `digest: sha256:${"e".repeat(64)}\n` },
    ],
  });
  await expect(main(["--version", version, "--push"])).rejects.toThrow(/latest image digest/);
  delete process.env.NODEJS_REPOSITORY_ROOT;
  output.mockRestore();
});
