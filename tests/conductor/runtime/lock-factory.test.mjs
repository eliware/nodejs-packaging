import { expect, jest, test } from "@jest/globals";

const conductorLock = jest.fn(() => ({ kind: "local" }));
const publicationLock = jest.fn(() => ({ kind: "lease" }));
jest.unstable_mockModule("../../../src/conductor/runtime/lock.mjs", () => ({
  default: conductorLock,
}));
jest.unstable_mockModule("../../../src/conductor/runtime/publication-lock.mjs", () => ({
  default: publicationLock,
}));
const { default: createConductorLock } =
  await import("../../../src/conductor/runtime/lock-factory.mjs");

test("selects the local lock outside Kubernetes", () => {
  expect(createConductorLock({ stateRoot: "/state", runId: "run" })).toEqual({ kind: "local" });
  expect(conductorLock).toHaveBeenCalledWith({ stateRoot: "/state", runId: "run" });
});

test("requires and selects a publication Lease in Kubernetes", () => {
  expect(() =>
    createConductorLock({
      stateRoot: "/state",
      runId: "run",
      env: { KUBERNETES_SERVICE_HOST: "cluster" },
    }),
  ).toThrow("require a publication Lease");
  expect(
    createConductorLock({
      stateRoot: "/state",
      runId: "run",
      env: {
        KUBERNETES_SERVICE_HOST: "cluster",
        NODEJS_PUBLICATION_LEASE: "publication",
        NODEJS_PUBLICATION_NAMESPACE: "packaging",
      },
    }),
  ).toEqual({ kind: "lease" });
  expect(publicationLock).toHaveBeenCalledWith({
    runId: "run",
    name: "publication",
    namespace: "packaging",
  });
});
