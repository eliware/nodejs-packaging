import { expect, jest, test } from "@jest/globals";

const acquireLock = jest.fn();
const releaseLock = jest.fn();
const lock = { acquireLock, releaseLock };
const createConductorLock = jest.fn(() => lock);
jest.unstable_mockModule("../../../src/conductor/runtime/lock-factory.mjs", () => ({
  default: createConductorLock,
}));
const saveConductorState = jest.fn(async () => {});
jest.unstable_mockModule("../../../src/conductor/runtime/state-file.mjs", () => ({
  default: saveConductorState,
}));
const { default: conductorState } = await import("../../../src/conductor/runtime/state.mjs");

test("composes lock operations with state persistence", async () => {
  const stateRoot = "/virtual/conductor-state";
  const dependencies = { isProcessAlive: jest.fn() };
  const state = conductorState({ stateRoot, runId: "run-1", ...dependencies });
  const value = { stage: "complete" };

  expect(createConductorLock).toHaveBeenCalledWith({ stateRoot, runId: "run-1", ...dependencies });
  expect(state.acquireLock).toBe(acquireLock);
  expect(state.releaseLock).toBe(releaseLock);
  await state.saveState(value);
  expect(saveConductorState).toHaveBeenCalledWith(stateRoot, value);
});
