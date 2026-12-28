import path from "node:path";
import { expect, test } from "@jest/globals";
import resolveSourceDirectory from "../../src/prepare/source-path.mjs";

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
