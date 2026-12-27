import { expect, jest, test } from "@jest/globals";
import recoverStaleLock from "../../../../src/conductor/runtime/lock/recovery.mjs";

function options(overrides = {}) {
  return {
    lockPath: "/virtual/conductor/lock",
    runId: "run-1",
    readOwner: jest.fn(async () => JSON.stringify({ pid: 1234 })),
    getInfo: jest.fn(async () => ({ mtimeMs: 0 })),
    isProcessAlive: jest.fn(async () => false),
    moveStaleLock: jest.fn(async () => {}),
    removeStaleLock: jest.fn(async () => {}),
    heldError: new Error("lock is held"),
    ...overrides,
  };
}

test("moves and removes a lock owned by an exited process", async () => {
  const input = options();
  await expect(recoverStaleLock(input)).resolves.toBeUndefined();
  expect(input.moveStaleLock).toHaveBeenCalledWith(
    input.lockPath,
    expect.stringMatching(/^\/virtual\/conductor\/lock\.stale-run-1-/),
  );
  expect(input.removeStaleLock).toHaveBeenCalledWith(expect.stringContaining(".stale-run-1-"), {
    recursive: true,
    force: true,
  });
});

test("uses filesystem removal when no removal function is supplied", async () => {
  await expect(recoverStaleLock(options({ removeStaleLock: undefined }))).resolves.toBeUndefined();
});

test("keeps a live process lock held", async () => {
  const input = options({ isProcessAlive: jest.fn(async () => true) });
  await expect(recoverStaleLock(input)).rejects.toBe(input.heldError);
  expect(input.moveStaleLock).not.toHaveBeenCalled();
});

test("keeps malformed owner data held", async () => {
  const input = options({ readOwner: jest.fn(async () => "{") });
  await expect(recoverStaleLock(input)).rejects.toBe(input.heldError);
});

test("recovers an old lock without an owner file", async () => {
  const input = options({
    readOwner: jest.fn(async () => {
      throw Object.assign(new Error("missing owner"), { code: "ENOENT" });
    }),
  });
  await expect(recoverStaleLock(input)).resolves.toBeUndefined();
  expect(input.getInfo).toHaveBeenCalledWith(input.lockPath);
});

test("keeps a recent lock without an owner file held", async () => {
  const input = options({
    readOwner: jest.fn(async () => {
      throw Object.assign(new Error("missing owner"), { code: "ENOENT" });
    }),
    getInfo: jest.fn(async () => ({ mtimeMs: Number.MAX_SAFE_INTEGER })),
  });
  await expect(recoverStaleLock(input)).rejects.toBe(input.heldError);
});

test("treats a moved lock as held and propagates other rename failures", async () => {
  const moved = options({
    moveStaleLock: jest.fn(async () => {
      throw Object.assign(new Error("already moved"), { code: "ENOENT" });
    }),
  });
  await expect(recoverStaleLock(moved)).rejects.toBe(moved.heldError);
  const denied = options({
    moveStaleLock: jest.fn(async () => {
      throw Object.assign(new Error("rename denied"), { code: "EACCES" });
    }),
  });
  await expect(recoverStaleLock(denied)).rejects.toThrow("rename denied");
});
