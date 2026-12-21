import { expect, jest, test } from "@jest/globals";

const acquireLock = jest.fn();
const releaseLock = jest.fn();
const lock = { acquireLock, releaseLock };
const conductorLock = jest.fn(() => lock);
const publicationLock = jest.fn(() => lock);
jest.unstable_mockModule("../../../src/conductor/runtime/publication-lock.mjs", () => ({
  default: publicationLock,
}));
const saveConductorState = jest.fn(async () => {});
jest.unstable_mockModule("../../../src/conductor/runtime/lock.mjs", () => ({
  default: conductorLock,
}));
jest.unstable_mockModule("../../../src/conductor/runtime/state-file.mjs", () => ({
  default: saveConductorState,
}));
const { default: conductorState } = await import("../../../src/conductor/runtime/state.mjs");

test("composes lock operations with state persistence", async () => {
  const stateRoot = "/virtual/conductor-state";
  const dependencies = { isProcessAlive: jest.fn() };
  const state = conductorState({ stateRoot, runId: "run-1", ...dependencies });
  const value = { stage: "complete" };

  expect(conductorLock).toHaveBeenCalledWith({ stateRoot, runId: "run-1", ...dependencies });
  expect(state.acquireLock).toBe(acquireLock);
  expect(state.releaseLock).toBe(releaseLock);
  await state.saveState(value);
  expect(saveConductorState).toHaveBeenCalledWith(stateRoot, value);
});

test("requires a dedicated publication Lease in Kubernetes", () => {
  expect(() =>
    conductorState({
      stateRoot: "/state",
      runId: "run",
      env: { KUBERNETES_SERVICE_HOST: "cluster" },
    }),
  ).toThrow("require a publication Lease");
  const state = conductorState({
    stateRoot: "/state",
    runId: "run",
    env: {
      KUBERNETES_SERVICE_HOST: "cluster",
      NODEJS_PUBLICATION_LEASE: "publication",
      NODEJS_PUBLICATION_NAMESPACE: "packaging",
    },
  });
  expect(publicationLock).toHaveBeenCalledWith({
    runId: "run",
    name: "publication",
    namespace: "packaging",
  });
  expect(state.acquireLock).toBe(acquireLock);
});
