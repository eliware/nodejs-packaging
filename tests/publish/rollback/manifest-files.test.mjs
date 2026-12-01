import path from "node:path";
import { createHash } from "node:crypto";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:fs", () => ({ createReadStream: fs.createReadStream }));
const { default: validateManifestFiles } =
  await import("../../../src/publish/rollback/manifest-files.mjs");
const root = path.resolve("/virtual/generation");
const hash = "a".repeat(64);

function dependencies(overrides = {}) {
  return {
    hashFile: jest.fn(async () => hash),
    lstat: jest.fn(async () => ({
      size: 4,
      isFile: () => true,
      isDirectory: () => true,
      isSymbolicLink: () => false,
    })),
    ...overrides,
  };
}

test("validates manifest file paths, types, sizes, and hashes", async () => {
  await expect(
    validateManifestFiles(root, [{ path: "el10/node.rpm", sha256: hash, size: 4 }], dependencies()),
  ).resolves.toBeUndefined();

  for (const entry of [
    null,
    { path: 4, sha256: hash, size: 4 },
    { path: "", sha256: hash, size: 4 },
    { path: "file.rpm", sha256: 4, size: 4 },
    { path: "file.rpm", sha256: "invalid", size: 4 },
    { path: "file.rpm", sha256: hash, size: "4" },
    { path: "file.rpm", sha256: hash, size: -1 },
    { path: "/outside", sha256: hash, size: 4 },
    { path: "../outside", sha256: hash, size: 4 },
    { path: "dir/../outside", sha256: hash, size: 4 },
    { path: "dir\\..\\outside", sha256: hash, size: 4 },
    { path: "..", sha256: hash, size: 4 },
  ]) {
    await expect(validateManifestFiles(root, [entry], dependencies())).rejects.toThrow(
      "generation manifest contains an invalid file entry",
    );
  }
});

test("rejects non-files and changed file contents", async () => {
  const entry = { path: "file.rpm", sha256: hash, size: 4 };
  await expect(
    validateManifestFiles(root, [entry], {
      ...dependencies(),
      lstat: jest.fn(async () => ({ size: 4, isFile: () => false })),
    }),
  ).rejects.toThrow("generation file is not a regular file");
  await expect(
    validateManifestFiles(root, [entry], {
      ...dependencies(),
      hashFile: jest.fn(async () => "b".repeat(64)),
    }),
  ).rejects.toThrow("generation file integrity check failed");
});

test("rejects manifest paths through symbolic link directories", async () => {
  const entry = { path: "linked/file.rpm", sha256: hash, size: 4 };
  const lstat = jest.fn(async () => ({
    size: 4,
    isFile: () => true,
    isDirectory: () => true,
    isSymbolicLink: () => true,
  }));
  await expect(validateManifestFiles(root, [entry], { ...dependencies(), lstat })).rejects.toThrow(
    "generation file has an unsafe parent directory",
  );
  expect(lstat).toHaveBeenCalledTimes(1);
});

test("uses filesystem defaults to validate manifest files", async () => {
  const directory = "/virtual/manifest-files";
  await fs.mkdir(directory, { recursive: true });
  const content = "rpm bytes";
  const digest = createHash("sha256").update(content).digest("hex");
  await fs.writeFile(path.join(directory, "node.rpm"), content);
  await expect(
    validateManifestFiles(directory, [
      { path: "node.rpm", sha256: digest, size: Buffer.byteLength(content) },
    ]),
  ).resolves.toBeUndefined();
});
