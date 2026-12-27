import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createSnapshotState } =
  await import("../../../../src/publish/activation/snapshot/create.mjs");

test("creates unique backups and records missing destinations", async () => {
  const root = "/virtual/snapshot-create";
  const existing = path.join(root, "catalog.json");
  const missing = path.join(root, "manifest.json");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(existing, "old");
  const previous = await createSnapshotState([existing, existing, missing]);
  expect(previous.get(existing).type).toBe("path");
  expect(previous.get(missing)).toEqual({ type: "missing" });
  await expect(fs.readFile(previous.get(existing).backup, "utf8")).resolves.toBe("old");
});

test("records symbolic link targets without copying the link", async () => {
  const root = "/virtual/snapshot-create-link";
  const pointer = path.join(root, "stable");
  await fs.mkdir(root, { recursive: true });
  await fs.symlink("./generation", pointer);
  const previous = await createSnapshotState([pointer]);
  expect(previous.get(pointer)).toEqual({ type: "symlink", target: "./generation" });
});

test("cleans earlier backups when a later snapshot fails", async () => {
  const root = "/virtual/snapshot-create-cleanup";
  const existing = path.join(root, "catalog.json");
  const blocked = path.join(root, "blocked");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(existing, "original");
  await expect(
    createSnapshotState([existing, blocked], async (target) => {
      if (target === blocked) throw Object.assign(new Error("blocked"), { code: "EACCES" });
      return fs.lstat(target);
    }),
  ).rejects.toMatchObject({ code: "EACCES" });
  await expect(fs.readdir(root)).resolves.toEqual(["catalog.json"]);
});
