import { expect, jest, test } from "@jest/globals";

const execute = jest.fn();
const read = jest.fn();
const { default: publicationLock } =
  await import("../../../src/conductor/runtime/publication-lock.mjs");

const settings = { runId: "run-1", namespace: "packaging", name: "publication", execute, read };

test("requires a valid dedicated Lease identity", () => {
  for (const changes of [
    { namespace: "" },
    { namespace: undefined },
    { name: undefined },
    { name: "../other" },
    { runId: "" },
  ])
    expect(() => publicationLock({ ...settings, ...changes })).toThrow("requires a namespace");
});

test("uses the system Lease tools when no dependencies are provided", () => {
  expect(() =>
    publicationLock({ runId: "run-1", namespace: "packaging", name: "publication" }),
  ).not.toThrow();
});

test("serializes writers and preserves the resource version", async () => {
  let lease = { metadata: { resourceVersion: "1" }, spec: {} };
  read.mockReturnValue("token\n");
  execute.mockImplementation((_command, args, options) => {
    expect(options.input).toBe("Authorization: Bearer token\n");
    expect(args).toContain(
      "https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/packaging/leases/publication",
    );
    if (args.includes("PUT")) {
      const update = JSON.parse(args[args.indexOf("--data-binary") + 1]);
      expect(update.metadata.resourceVersion).toBe(lease.metadata.resourceVersion);
      lease = {
        ...update,
        metadata: { resourceVersion: String(Number(lease.metadata.resourceVersion) + 1) },
      };
    }
    return JSON.stringify(lease) + "\n200";
  });
  const first = publicationLock(settings);
  const second = publicationLock({ ...settings, runId: "run-2" });
  await expect(first.acquireLock()).resolves.toBe(true);
  await expect(second.acquireLock()).rejects.toThrow("lock is held");
  await expect(second.releaseLock()).rejects.toThrow("ownership changed");
  await expect(first.releaseLock()).resolves.toBe(true);
  await expect(second.acquireLock()).resolves.toBe(true);
  await expect(first.releaseLock()).rejects.toThrow("ownership changed");
});

test("fails closed on API errors, missing versions and conflicts", async () => {
  read.mockReturnValue("token");
  const lock = publicationLock(settings);
  execute.mockReturnValueOnce("{}\n403");
  await expect(lock.acquireLock()).rejects.toThrow("API status 403");
  execute.mockReturnValueOnce("{}\n200");
  await expect(lock.acquireLock()).rejects.toThrow("resource version");
  execute.mockReturnValueOnce("{}\n409");
  await expect(lock.acquireLock()).rejects.toThrow("lock is held");
  execute
    .mockReturnValueOnce('{"metadata":{"resourceVersion":"1"}}\n200')
    .mockReturnValueOnce("{}\n409");
  await expect(lock.acquireLock()).rejects.toThrow("lock is held");
  execute
    .mockReturnValueOnce(
      '{"metadata":{"resourceVersion":"1"},"spec":{"holderIdentity":"run-1"}}\n200',
    )
    .mockReturnValueOnce("{}\n409");
  await expect(lock.releaseLock()).rejects.toThrow("ownership changed");
  execute.mockReturnValueOnce("{}\n409");
  await expect(lock.releaseLock()).rejects.toThrow("ownership changed");
});
