import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import resolveSourceDirectory from "../../src/prepare/source-path.mjs";
import loadRpmInput from "../../src/rpm/input.mjs";

test("keeps the default and ignored state paths inside the repository", () => {
  const root = path.resolve("/virtual/packaging");
  expect(resolveSourceDirectory(root)).toBe(path.join(root, ".state/sources"));
  expect(resolveSourceDirectory(root, path.join(root, ".state"))).toBe(path.join(root, ".state"));
  expect(resolveSourceDirectory(root, path.join(root, ".state/cache"))).toBe(
    path.join(root, ".state/cache"),
  );
});

test("allows source caches outside the repository", () => {
  const root = path.resolve("/virtual/packaging");
  expect(resolveSourceDirectory(root, path.resolve("/var/cache/nodejs"))).toBe(
    path.resolve("/var/cache/nodejs"),
  );
  expect(resolveSourceDirectory(root, path.resolve("/"))).toBe(path.resolve("/"));
  expect(resolveSourceDirectory(root, path.dirname(root))).toBe(path.dirname(root));
});

test("rejects source caches in tracked repository paths", () => {
  const root = path.resolve("/virtual/packaging");
  for (const directory of [root, path.join(root, "build-config/cache")])
    expect(() => resolveSourceDirectory(root, directory)).toThrow(
      "NODEJS_SOURCE_DIR must be outside the repository or under ignored .state",
    );
});

test("rejects tracked source paths before a download can start", () => {
  const root = path.resolve("/virtual/packaging");
  const download = jest.fn();
  expect(() => {
    resolveSourceDirectory(root, path.join(root, "build-config/release-cache"));
    download();
  }).toThrow("NODEJS_SOURCE_DIR must be outside the repository or under ignored .state");
  expect(download).not.toHaveBeenCalled();
});

test("uses NODEJS_SOURCE_DIR for version-based release inputs", async () => {
  const root = path.resolve("/virtual/rpm");
  const cache = path.resolve("/virtual/source-cache");
  const releasePath = path.join(cache, "26.13.1/release-input.json");
  const input = {
    node_version: "26.13.1",
    target: { architecture: "x86_64", version: "10" },
    source: { file: "node.tar.xz", sha256: "node-sha256" },
    npm: { version: "12.2.3", file: "npm.tgz", integrity: "sha512-npm-sha512" },
  };
  const previous = process.env.NODEJS_SOURCE_DIR;
  process.env.NODEJS_SOURCE_DIR = cache;
  const readFile = jest.fn(async (file) => {
    if (file === releasePath) return JSON.stringify(input);
    throw new Error(`unexpected read: ${file}`);
  });
  const hashFile = jest
    .fn()
    .mockResolvedValueOnce("node-sha256")
    .mockResolvedValueOnce("npm-sha512");
  try {
    const result = await loadRpmInput(["--version", "26.13.1"], {
      root,
      readFile,
      hashFile,
      osRelease: 'ID="centos"\nVERSION_ID="10"\n',
      architecture: "x64",
    });
    expect(readFile).toHaveBeenCalledWith(releasePath, "utf8");
    expect(result.archive).toBe(path.join(cache, "26.13.1/node.tar.xz"));
  } finally {
    if (previous === undefined) delete process.env.NODEJS_SOURCE_DIR;
    else process.env.NODEJS_SOURCE_DIR = previous;
  }
});
