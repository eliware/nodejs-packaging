import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: cleanupSnapshot } =
  await import("../../../../src/publish/activation/snapshot/cleanup.mjs");

test("removes path backups and ignores symlink snapshots", async () => {
  const backup = path.join("/virtual/snapshot-cleanup", "catalog.backup");
  await fs.mkdir(path.dirname(backup), { recursive: true });
  await fs.writeFile(backup, "old");
  const results = await cleanupSnapshot(
    new Map([
      ["/virtual/catalog", { type: "path", backup }],
      ["/virtual/stable", { type: "symlink", target: "./old" }],
    ]),
  );
  expect(results).toHaveLength(1);
  await expect(fs.stat(backup)).rejects.toMatchObject({ code: "ENOENT" });
});
