import { expect, jest, test } from "@jest/globals";

const spawn = jest.fn();
const readFile = jest.fn();
const writeFile = jest.fn();
const save = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ spawnSync: spawn }));
jest.unstable_mockModule("node:fs/promises", () => ({ readFile, writeFile }));
jest.unstable_mockModule("../../src/image/record.mjs", () => ({ default: save }));
jest.unstable_mockModule("../../src/image/buildkit/pool.mjs", () => ({
  default: (task) => task("tcp://builder:1234", new AbortController().signal),
}));
jest.unstable_mockModule("../../src/image/buildkit/run.mjs", () => ({
  default: (command, args) => spawn(command, args),
}));
const { default: createBuildkit } = await import("../../src/image/buildkit.mjs");
const { runImageTool, buildkitConnection, registryDigest, promoteImage, buildWithBuildkit } =
  createBuildkit();

const digest = `sha256:${"a".repeat(64)}`;
const env = {
  BUILDKIT_HOST: "tcp://builder:1234",
  BUILDKIT_TLS_CA: "/ca",
  BUILDKIT_TLS_CERT: "/cert",
  BUILDKIT_TLS_KEY: "/key",
};
const input = {
  root: "/project",
  context: "/context",
  version: "26.15.1",
  generationId: "generation",
  publishedRelease: {
    npm: { version: "12.2.3" },
    source: { sha256: "b".repeat(64) },
    package: { sha256: "c".repeat(64) },
    generation_id: "generation",
  },
  rpmData: "rpm",
  publicKeyData: "key",
  target: { image: "ghcr.io/example/node" },
  baseImage: "quay.io/centos/centos:stream10",
  baseDigest: `quay.io/centos/centos@${digest}`,
  pushImage: true,
  deferLatest: true,
  args: new Map(),
};

test("runs image tools and rejects failures", () => {
  spawn.mockReturnValueOnce({ status: 0, stdout: " ok " });
  expect(runImageTool("tool", [])).toBe("ok");
  const failure = new Error("missing");
  spawn.mockReturnValueOnce({ error: failure });
  expect(() => runImageTool("tool", [])).toThrow(failure);
  spawn.mockReturnValueOnce({ status: 1 });
  expect(() => runImageTool("tool", [])).toThrow("tool exited with status 1");
});

test("requires mutual TLS and validates registry promotion", () => {
  expect(() => buildkitConnection({})).toThrow("BuildKit requires");
  expect(buildkitConnection(env)).toEqual([
    "--addr",
    "tcp://builder:1234",
    "--tlscacert",
    "/ca",
    "--tlscert",
    "/cert",
    "--tlskey",
    "/key",
  ]);
  const run = jest.fn().mockReturnValue(digest);
  expect(promoteImage("registry/image", digest, run)).toBe(digest);
  expect(run).toHaveBeenCalledWith("skopeo", [
    "copy",
    "--all",
    "--preserve-digests",
    `docker://registry/image@${digest}`,
    "docker://registry/image:latest",
  ]);
  expect(() => promoteImage("registry/image", "bad", run)).toThrow("Invalid image digest");
  expect(() => registryDigest("image", () => "bad")).toThrow("Registry did not return");
  expect(() =>
    promoteImage("registry/image", digest, (command, args) =>
      args[0] === "copy" ? "" : `sha256:${"b".repeat(64)}`,
    ),
  ).toThrow("does not match");
});

test("builds, verifies and records a deferred publication", async () => {
  const run = jest.fn().mockReturnValue(digest);
  readFile.mockResolvedValue(
    JSON.stringify({
      "containerimage.config.digest": digest,
      "containerimage.digest": digest,
    }),
  );
  await buildWithBuildkit(input, { run, env });
  expect(run.mock.calls[0][0]).toBe("buildctl");
  expect(run.mock.calls[0][1]).toContain("type=image,name=ghcr.io/example/node:26.15.1,push=true");
  expect(run).toHaveBeenCalledTimes(2);
  expect(save).toHaveBeenCalledWith(
    expect.any(String),
    expect.objectContaining({
      digest,
      local_image_id: digest,
      published: true,
    }),
  );
  expect(writeFile).toHaveBeenCalledTimes(2);
});

test("supports local output and immediate promotion", async () => {
  const run = jest.fn().mockReturnValue(digest);
  readFile.mockResolvedValue(
    JSON.stringify({
      "containerimage.config.digest": digest,
      "containerimage.digest": digest,
    }),
  );
  await buildWithBuildkit({ ...input, pushImage: false }, { run, env });
  expect(run).toHaveBeenCalledTimes(1);
  expect(save).toHaveBeenLastCalledWith(
    expect.any(String),
    expect.objectContaining({
      digest: null,
      published: false,
    }),
  );
  run.mockClear();
  await buildWithBuildkit({ ...input, deferLatest: false }, { run, env });
  expect(run).toHaveBeenCalledTimes(4);
});

test("rejects missing or mismatched build metadata", async () => {
  const run = jest.fn().mockReturnValue("bad");
  readFile.mockResolvedValueOnce("{}");
  await expect(buildWithBuildkit(input, { run, env })).rejects.toThrow("config digest");
  readFile.mockResolvedValueOnce(
    JSON.stringify({
      "containerimage.config.digest": digest,
      "containerimage.digest": digest,
    }),
  );
  await expect(buildWithBuildkit(input, { run, env })).rejects.toThrow("valid image digest");
  readFile.mockResolvedValueOnce(
    JSON.stringify({
      "containerimage.config.digest": digest,
    }),
  );
  await expect(buildWithBuildkit(input, { run, env })).rejects.toThrow("does not match");
});

test("uses the default tool and storage dependencies", async () => {
  const previous = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  Object.assign(process.env, env);
  spawn.mockReturnValue({ status: 0, stdout: digest });
  readFile.mockResolvedValue(
    JSON.stringify({
      "containerimage.config.digest": digest,
      "containerimage.digest": digest,
    }),
  );
  try {
    expect(registryDigest("registry/image")).toBe(digest);
    expect(promoteImage("registry/image", digest)).toBe(digest);
    await buildWithBuildkit(input);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    spawn.mockReset();
  }
});
