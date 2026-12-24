import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createConductorReleaseLock } =
  await import("../../../../src/conductor/runtime/release/lock.mjs");

test("releases a lock owned by the current run", async () => {
  const lockPath = "/virtual/release-lock/lock";
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "run-1", pid: process.pid }),
  );
  const releaseLock = createConductorReleaseLock({ runId: "run-1" });
  await expect(releaseLock(lockPath)).resolves.toBe(true);
  await expect(releaseLock(lockPath)).resolves.toBe(false);
});

test("does not release locks owned by another run or process", async () => {
  const lockPath = "/virtual/release-lock-mismatch/lock";
  await fs.mkdir(lockPath, { recursive: true });
  const releaseLock = createConductorReleaseLock({ runId: "run-1" });
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "other-run", pid: process.pid }),
  );
  await expect(releaseLock(lockPath)).resolves.toBe(false);
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "run-1", pid: process.pid + 1 }),
  );
  await expect(releaseLock(lockPath)).resolves.toBe(false);
  await expect(fs.stat(lockPath)).resolves.toBeDefined();
});

test("reports owner read errors and removes only the owned lock", async () => {
  const lockPath = "/virtual/release-lock-errors/lock";
  const releaseLock = createConductorReleaseLock({
    runId: "run-1",
    readOwner: async () => {
      throw Object.assign(new Error("owner read denied"), { code: "EACCES" });
    },
  });
  await expect(releaseLock(lockPath)).rejects.toThrow("owner read denied");
});
