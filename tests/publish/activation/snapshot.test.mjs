import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createActivationSnapshot } =
  await import("../../../src/publish/activation/snapshot.mjs");

test("restores paths and removes destinations that were missing", async () => {
  const root = "/virtual/activation-snapshot";
  const existing = path.join(root, "catalog.json");
  const missing = path.join(root, "manifest.json");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(existing, "old");
  const snapshot = await createActivationSnapshot([existing, missing]);
  await fs.writeFile(existing, "new");
  await fs.writeFile(missing, "new manifest");
  expect(await snapshot.restore({ replacePointer: jest.fn() })).toEqual([]);
  await expect(fs.readFile(existing, "utf8")).resolves.toBe("old");
  await expect(fs.stat(missing)).rejects.toMatchObject({ code: "ENOENT" });
  await snapshot.cleanup();
});

test("restores symbolic links through the pointer writer", async () => {
  const root = "/virtual/activation-link";
  const pointer = path.join(root, "stable");
  await fs.mkdir(root, { recursive: true });
  const originalTarget = "./missing/../old-generation";
  await fs.symlink(originalTarget, pointer);
  const snapshot = await createActivationSnapshot([pointer]);
  await fs.rm(pointer, { force: true });
  const restorePointer = async (destination, target) => {
    await fs.rm(destination, { force: true });
    await fs.symlink(target, destination);
  };
  expect(await snapshot.restore({ restorePointer })).toEqual([]);
  await expect(fs.readlink(pointer)).resolves.toBe(originalTarget);
});
