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
  await expect(lock.releaseLock(lockPath)).resolves.toBe(false);
});

test("does not release locks owned by another run or process", async () => {
  const stateRoot = "/virtual/lock-owner-mismatch";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({ stateRoot, runId: "run-1" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "other-run", pid: process.pid }),
  );
  await expect(lock.releaseLock(lockPath)).resolves.toBe(false);
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "run-1", pid: process.pid + 1 }),
  );
  await expect(lock.releaseLock(lockPath)).resolves.toBe(false);
  await expect(fs.stat(lockPath)).resolves.toBeDefined();
});

test("recovers an exited owner and keeps a live owner lock held", async () => {
  const stateRoot = "/virtual/lock-stale-owner";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({ stateRoot, runId: "run-stale" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("process not found"), { code: "ESRCH" });
  });
  try {
    await expect(lock.acquireLock(lockPath)).resolves.toBe(true);
    expect(JSON.parse(await fs.readFile(path.join(lockPath, "owner.json"), "utf8"))).toMatchObject({
      run_id: "run-stale",
    });
  } finally {
    kill.mockRestore();
  }

  await fs.rm(lockPath, { recursive: true, force: true });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: process.pid }));
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
});

test("recovers an old lock directory with no owner record", async () => {
  const stateRoot = "/virtual/lock-ownerless";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({ stateRoot, runId: "run-ownerless" });
  await fs.mkdir(lockPath, { recursive: true });
  await expect(lock.acquireLock(lockPath)).resolves.toBe(true);
  await expect(fs.readFile(path.join(lockPath, "owner.json"), "utf8")).resolves.toContain(
    "run-ownerless",
  );
});

test("reports lock owner read and process inspection errors", async () => {
  const stateRoot = "/virtual/lock-owner-errors";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const unreadable = conductorLock({
    stateRoot,
    runId: "run-errors",
    readOwner: async () => {
      throw Object.assign(new Error("owner read denied"), { code: "EACCES" });
    },
  });
  await expect(unreadable.acquireLock(lockPath)).rejects.toThrow("owner read denied");

  const inspectionError = conductorLock({
    stateRoot,
    runId: "run-errors",
    isProcessAlive: async () => {
      throw new Error("permission denied");
    },
  });
  await expect(inspectionError.acquireLock(lockPath)).rejects.toThrow("permission denied");

  const releaseError = conductorLock({
    stateRoot,
    runId: "run-errors",
    readOwner: async () => {
      throw Object.assign(new Error("release owner read denied"), { code: "EACCES" });
    },
  });
  await expect(releaseError.releaseLock(lockPath)).rejects.toThrow("release owner read denied");
});

test("propagates lock creation errors unrelated to an existing lock", async () => {
  const stateRoot = "/virtual/lock-create-error";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({
    stateRoot,
    runId: "run-create-error",
    createDirectory: async (target, options) => {
      if (target === lockPath)
        throw Object.assign(new Error("directory denied"), { code: "EACCES" });
      return fs.mkdir(target, options);
    },
  });
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("directory denied");
});

test("removes a new lock when writing its owner record fails", async () => {
  const stateRoot = "/virtual/lock-owner-write-error";
  const lockPath = path.join(stateRoot, "lock");
  const lock = conductorLock({
    stateRoot,
    runId: "run-owner-write-error",
    writeOwner: async () => {
      throw new Error("owner write failed");
    },
  });
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("owner write failed");
  await expect(fs.stat(lockPath)).rejects.toMatchObject({ code: "ENOENT" });
});

test("treats permission errors as live process owners", async () => {
  const stateRoot = "/virtual/lock-permission-owner";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const lock = conductorLock({ stateRoot, runId: "run-permission" });
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("permission denied"), { code: "EPERM" });
  });
  try {
    await expect(lock.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
  } finally {
    kill.mockRestore();
  }
});

test("propagates unexpected operating system process errors", async () => {
  const stateRoot = "/virtual/lock-os-process-error";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const lock = conductorLock({ stateRoot, runId: "run-os-error" });
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("system process error"), { code: "EIO" });
  });
  try {
    await expect(lock.acquireLock(lockPath)).rejects.toThrow("system process error");
  } finally {
    kill.mockRestore();
  }
});

test("allows only one process to claim an exited owner's lock", async () => {
  const stateRoot = "/virtual/lock-race";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const lock = conductorLock({
    stateRoot,
    runId: "run-race",
    isProcessAlive: async () => false,
    moveStaleLock: async (source, destination) => {
      await fs.rename(source, destination);
      await fs.mkdir(source);
    },
  });
  await expect(lock.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
});

test("reports failures while recovering an exited owner's lock", async () => {
  const stateRoot = "/virtual/lock-recovery-errors";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const moveError = conductorLock({
    stateRoot,
    runId: "run-move-error",
    isProcessAlive: async () => false,
    moveStaleLock: async () => {
      throw Object.assign(new Error("rename denied"), { code: "EACCES" });
    },
  });
  await expect(moveError.acquireLock(lockPath)).rejects.toThrow("rename denied");

  const movedError = conductorLock({
    stateRoot,
    runId: "run-moved-error",
    isProcessAlive: async () => false,
    moveStaleLock: async () => {
      throw Object.assign(new Error("lock already moved"), { code: "ENOENT" });
    },
  });
  await expect(movedError.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");

  let attempts = 0;
  const createError = conductorLock({
    stateRoot,
    runId: "run-recreate-error",
    isProcessAlive: async () => false,
    createDirectory: async (target, options) => {
      if (target === lockPath && ++attempts === 2)
        throw Object.assign(new Error("recreate denied"), { code: "EACCES" });
      return fs.mkdir(target, options);
    },
  });
  await expect(createError.acquireLock(lockPath)).rejects.toThrow("recreate denied");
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
