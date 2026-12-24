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

test("keeps rollback backups separate for overlapping snapshots", async () => {
  const root = "/virtual/overlapping-activation-snapshots";
  const destination = path.join(root, "catalog.json");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(destination, "original");
  const first = await createActivationSnapshot([destination]);
  await fs.writeFile(destination, "first update");
  const second = await createActivationSnapshot([destination]);
  await fs.writeFile(destination, "second update");

  expect(await first.restore({ restorePointer: jest.fn() })).toEqual([]);
  await expect(fs.readFile(destination, "utf8")).resolves.toBe("original");
  await second.cleanup();
});

test("ignores duplicate destinations and reports restore failures", async () => {
  const root = "/virtual/activation-snapshot-branches";
  const destination = path.join(root, "stable");
  await fs.mkdir(root, { recursive: true });
  await fs.symlink("./generation", destination);
  const snapshot = await createActivationSnapshot([destination, destination]);
  const restoreError = new Error("restore failed");
  expect(
    await snapshot.restore({
      restorePointer: async () => {
        throw restoreError;
      },
    }),
  ).toEqual([restoreError]);
  await snapshot.cleanup();

  const inspectFailure = Object.assign(new Error("inspect failed"), { code: "EACCES" });
  await expect(
    createActivationSnapshot([path.join(root, "blocked")], async () => {
      throw inspectFailure;
    }),
  ).rejects.toBe(inspectFailure);
});

test("cleans earlier backups when a later snapshot fails", async () => {
  const root = "/virtual/activation-snapshot-cleanup";
  const existing = path.join(root, "catalog.json");
  const blocked = path.join(root, "blocked");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(existing, "original");
  await expect(
    createActivationSnapshot([existing, blocked], async (target) => {
      if (target === blocked) throw Object.assign(new Error("blocked"), { code: "EACCES" });
      return fs.lstat(target);
    }),
  ).rejects.toMatchObject({ code: "EACCES" });
  await expect(fs.readdir(root)).resolves.toEqual(["catalog.json"]);
});
