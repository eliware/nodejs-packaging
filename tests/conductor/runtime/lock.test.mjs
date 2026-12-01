import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: conductorLock } = await import("../../../src/conductor/runtime/lock.mjs");

test("acquires and releases a lock owned by the current run", async () => {
  const stateRoot = "/virtual/lock-module";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({ stateRoot, runId: "run-1" });
  await expect(lock.acquireLock(lockPath)).resolves.toBe(true);
  await expect(fs.readFile(path.join(lockPath, "owner.json"), "utf8")).resolves.toContain(
    '"run_id": "run-1"',
  );
  await expect(lock.releaseLock(lockPath)).resolves.toBe(true);
});
