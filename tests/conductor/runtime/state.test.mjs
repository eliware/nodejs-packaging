import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: conductorState } = await import("../../../src/conductor/runtime/state.mjs");

test("creates and removes a lock and saves state atomically", async () => {
  const stateRoot = "/virtual/conductor-state";
  const state = conductorState({ stateRoot, runId: "run-1" });
  const lockPath = path.join(stateRoot, "lock");
  await expect(state.acquireLock(lockPath)).resolves.toBe(true);
  const owner = JSON.parse(await fs.readFile(path.join(lockPath, "owner.json"), "utf8"));
  expect(owner).toEqual(expect.objectContaining({ run_id: "run-1", pid: process.pid }));
  await state.saveState({ stage: "complete" });
  await state.releaseLock(lockPath);
  await expect(fs.stat(lockPath)).rejects.toMatchObject({ code: "ENOENT" });
  await expect(state.releaseLock(lockPath)).resolves.toBe(false);

  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "other-run", pid: process.pid }),
  );
  await expect(state.releaseLock(lockPath)).resolves.toBe(false);
  await expect(fs.stat(lockPath)).resolves.toBeDefined();
  await fs.writeFile(
    path.join(lockPath, "owner.json"),
    JSON.stringify({ run_id: "run-1", pid: process.pid + 1 }),
  );
  await expect(state.releaseLock(lockPath)).resolves.toBe(false);
  await fs.rm(lockPath, { recursive: true, force: true });
});

test("recovers a stale lock and keeps a lock held by a live process", async () => {
  const stateRoot = "/virtual/conductor-stale-state";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({ stateRoot, runId: "run-2" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("process not found"), { code: "ESRCH" });
  });
  try {
    await expect(state.acquireLock(lockPath)).resolves.toBe(true);
    expect(JSON.parse(await fs.readFile(path.join(lockPath, "owner.json"), "utf8"))).toMatchObject({
      run_id: "run-2",
    });
  } finally {
    kill.mockRestore();
  }

  await fs.rm(lockPath, { recursive: true, force: true });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: process.pid }));
  await expect(state.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
});

test("recovers a stale lock directory with no owner record", async () => {
  const stateRoot = "/virtual/conductor-ownerless-state";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({ stateRoot, runId: "run-3" });
  await fs.mkdir(lockPath, { recursive: true });
  await expect(state.acquireLock(lockPath)).resolves.toBe(true);
  await expect(fs.readFile(path.join(lockPath, "owner.json"), "utf8")).resolves.toContain("run-3");
});

test("reports lock errors that do not indicate stale owners", async () => {
  const stateRoot = "/virtual/conductor-lock-errors";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const unreadableState = conductorState({
    stateRoot,
    runId: "run-4",
    readOwner: async () => {
      throw Object.assign(new Error("denied"), { code: "EACCES" });
    },
  });
  await expect(unreadableState.acquireLock(lockPath)).rejects.toThrow("denied");

  const processErrorState = conductorState({
    stateRoot,
    runId: "run-4",
    isProcessAlive: async () => {
      throw Object.assign(new Error("permission denied"), { code: "EPERM" });
    },
  });
  await expect(processErrorState.acquireLock(lockPath)).rejects.toThrow("permission denied");
  const releaseErrorState = conductorState({
    stateRoot,
    runId: "run-4",
    readOwner: async () => {
      throw Object.assign(new Error("owner read denied"), { code: "EACCES" });
    },
  });
  await expect(releaseErrorState.releaseLock(lockPath)).rejects.toThrow("owner read denied");
});

test("propagates lock creation errors unrelated to an existing lock", async () => {
  const stateRoot = "/virtual/conductor-mkdir-error";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({
    stateRoot,
    runId: "run-5",
    createDirectory: async (target, options) => {
      if (target === lockPath) throw Object.assign(new Error("denied"), { code: "EACCES" });
      return fs.mkdir(target, options);
    },
  });
  await expect(state.acquireLock(lockPath)).rejects.toThrow("denied");
});

test("removes a newly created lock when the owner record cannot be written", async () => {
  const stateRoot = "/virtual/conductor-owner-write-error";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({
    stateRoot,
    runId: "run-owner-write",
    writeOwner: async () => {
      throw new Error("owner write failed");
    },
  });
  await expect(state.acquireLock(lockPath)).rejects.toThrow("owner write failed");
  await expect(fs.stat(lockPath)).rejects.toMatchObject({ code: "ENOENT" });
});

test("recovers locks with invalid owner process identifiers", async () => {
  const stateRoot = "/virtual/conductor-invalid-owner";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({ stateRoot, runId: "run-6" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: "invalid" }));
  await expect(state.acquireLock(lockPath)).resolves.toBe(true);
  await expect(state.releaseLock(lockPath)).resolves.toBe(true);
});

test("treats permission denied as a live lock owner", async () => {
  const stateRoot = "/virtual/conductor-eperm-lock";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({ stateRoot, runId: "run-11" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("permission denied"), { code: "EPERM" });
  });
  try {
    await expect(state.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
  } finally {
    kill.mockRestore();
  }
});

test("propagates unexpected process inspection errors", async () => {
  const stateRoot = "/virtual/conductor-process-error";
  const lockPath = path.join(stateRoot, "lock");
  const state = conductorState({ stateRoot, runId: "run-process-error" });
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const kill = jest.spyOn(process, "kill").mockImplementation(() => {
    throw Object.assign(new Error("process inspection failed"), { code: "EIO" });
  });
  try {
    await expect(state.acquireLock(lockPath)).rejects.toThrow("process inspection failed");
  } finally {
    kill.mockRestore();
  }
});

test("allows only one process to claim a stale lock", async () => {
  const stateRoot = "/virtual/conductor-stale-race";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const state = conductorState({
    stateRoot,
    runId: "run-7",
    isProcessAlive: async () => false,
    moveStaleLock: async (source, destination) => {
      await fs.rename(source, destination);
      await fs.mkdir(source);
    },
  });
  await expect(state.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");

  const racedState = conductorState({
    stateRoot,
    runId: "run-8",
    isProcessAlive: async () => false,
    moveStaleLock: async () => {
      throw Object.assign(new Error("lock already moved"), { code: "ENOENT" });
    },
  });
  await expect(racedState.acquireLock(lockPath)).rejects.toThrow("conductor lock is held");
});

test("propagates stale-lock recovery errors", async () => {
  const stateRoot = "/virtual/conductor-stale-errors";
  const lockPath = path.join(stateRoot, "lock");
  await fs.mkdir(lockPath, { recursive: true });
  await fs.writeFile(path.join(lockPath, "owner.json"), JSON.stringify({ pid: 12345 }));
  const moveErrorState = conductorState({
    stateRoot,
    runId: "run-9",
    isProcessAlive: async () => false,
    moveStaleLock: async () => {
      throw Object.assign(new Error("rename denied"), { code: "EACCES" });
    },
  });
  await expect(moveErrorState.acquireLock(lockPath)).rejects.toThrow("rename denied");

  let lockAttempts = 0;
  const createErrorState = conductorState({
    stateRoot,
    runId: "run-10",
    isProcessAlive: async () => false,
    createDirectory: async (target, options) => {
      if (target === lockPath && ++lockAttempts === 2)
        throw Object.assign(new Error("create denied"), { code: "EACCES" });
      return fs.mkdir(target, options);
    },
  });
  await expect(createErrorState.acquireLock(lockPath)).rejects.toThrow("create denied");
});
