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

test("uses a unique stale-lock path when a previous recovery path exists", async () => {
  const stateRoot = "/virtual/lock-stale-collision";
  const lockPath = path.join(stateRoot, "lock");
  const existingStalePath = `${lockPath}.stale-run-1`;
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  await fs.mkdir(existingStalePath, { recursive: true });
  await fs.writeFile(path.join(existingStalePath, "marker"), "preserve previous recovery");
  const lock = conductorLock({ stateRoot, runId: "run-1", isProcessAlive: async () => false });

  await expect(lock.acquireLock(lockPath)).resolves.toBe(true);
  await expect(fs.readFile(path.join(existingStalePath, "marker"), "utf8")).resolves.toBe(
    "preserve previous recovery",
  );
  await expect(fs.readFile(path.join(lockPath, "owner.json"), "utf8")).resolves.toContain(
    '"run_id": "run-1"',
  );
  await lock.releaseLock(lockPath);
});

test("recovers a lock with a malformed process id", async () => {
  const stateRoot = "/virtual/lock-malformed-owner";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: "invalid" }));
  const lock = conductorLock({ stateRoot, runId: "run-2" });
  await expect(lock.acquireLock(lockPath)).resolves.toBe(true);
  await expect(lock.releaseLock(lockPath)).resolves.toBe(true);
});

test("propagates unexpected process inspection errors", async () => {
  const stateRoot = "/virtual/lock-process-error";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 1234 }));
  const lock = conductorLock({
    stateRoot,
    runId: "run-3",
    isProcessAlive: () => {
      throw new Error("process inspection failed");
    },
  });
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("process inspection failed");
});

test("keeps a lock with malformed owner JSON held", async () => {
  const stateRoot = "/virtual/lock-malformed-json";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), "{");
  const lock = conductorLock({
    stateRoot,
    runId: "run-4",
    getInfo: async () => ({ mtimeMs: 0 }),
  });
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
});
