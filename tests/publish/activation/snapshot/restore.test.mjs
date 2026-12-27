import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: restoreSnapshot } =
  await import("../../../../src/publish/activation/snapshot/restore.mjs");

test("restores files, removes missing paths, and recreates symlinks", async () => {
  const root = "/virtual/snapshot-restore";
  const existing = path.join(root, "catalog.json");
  const missing = path.join(root, "manifest.json");
  const pointer = path.join(root, "stable");
  const backup = `${existing}.backup`;
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(existing, "new");
  await fs.writeFile(missing, "new manifest");
  await fs.writeFile(backup, "old");
  const previous = new Map([
    [existing, { type: "path", backup }],
    [missing, { type: "missing" }],
    [pointer, { type: "symlink", target: "./old-generation" }],
  ]);
  const restorePointer = async (destination, target) => fs.symlink(target, destination);
  expect(await restoreSnapshot(previous, { restorePointer })).toEqual([]);
  await expect(fs.readFile(existing, "utf8")).resolves.toBe("old");
  await expect(fs.stat(missing)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(fs.readlink(pointer)).resolves.toBe("./old-generation");
});

test("collects restore failures and continues restoring", async () => {
  const failure = new Error("restore failed");
  const previous = new Map([["/virtual/stable", { type: "symlink", target: "./old" }]]);
  await expect(
    restoreSnapshot(previous, {
      restorePointer: async () => {
        throw failure;
      },
    }),
  ).resolves.toEqual([failure]);
});
