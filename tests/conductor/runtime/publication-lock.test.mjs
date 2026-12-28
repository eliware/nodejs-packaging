import { expect, jest, test } from "@jest/globals";

const execute = jest.fn();
const read = jest.fn();
const interval = jest.fn(() => 1);
const clear = jest.fn();
const { default: publicationLock } =
  await import("../../../src/conductor/runtime/publication-lock.mjs");

const settings = {
  runId: "run-1",
  namespace: "packaging",
  name: "publication",
  execute,
  read,
  interval,
  clear,
};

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
  await expect(second.releaseLock()).resolves.toBe(true);
  await expect(second.releaseLock()).resolves.toBe(false);
});

test("reclaims expired holders and renews an owned Lease", async () => {
  let lease = {
    metadata: { resourceVersion: "1" },
    spec: {
      holderIdentity: "stopped-run",
      renewTime: "2000-01-01T00:00:00.000000Z",
      leaseDurationSeconds: 90,
    },
  };
  let renew;
  read.mockReturnValue("token");
  execute.mockImplementation((_command, args) => {
    if (args.includes("PUT")) {
      lease = {
        ...JSON.parse(args[args.indexOf("--data-binary") + 1]),
        metadata: { resourceVersion: String(Number(lease.metadata.resourceVersion) + 1) },
      };
    }
    return `${JSON.stringify(lease)}\n200`;
  });
  const lock = publicationLock({
    ...settings,
    interval: (callback) => {
      renew = callback;
      return 7;
    },
  });
  await expect(lock.acquireLock()).resolves.toBe(true);
  expect(lease.spec.holderIdentity).toBe("run-1");
  expect(lease.spec.leaseDurationSeconds).toBe(90);
  renew();
  expect(lock.signal.aborted).toBe(false);
  expect(lease.spec.renewTime).not.toBe("2000-01-01T00:00:00.000000Z");
  await expect(lock.releaseLock()).resolves.toBe(true);
  expect(clear).toHaveBeenCalledWith(7);
});

test("keeps a holder with no valid expiration time locked", async () => {
  read.mockReturnValue("token");
  for (const spec of [
    { holderIdentity: "stopped-run", acquireTime: "invalid", leaseDurationSeconds: 90 },
    {
      holderIdentity: "active-run",
      acquireTime: "2999-01-01T00:00:00.000Z",
      leaseDurationSeconds: 90,
    },
    { holderIdentity: "unknown-run" },
  ]) {
    execute.mockReturnValueOnce(
      `${JSON.stringify({ metadata: { resourceVersion: "1" }, spec })}\n200`,
    );
    await expect(publicationLock(settings).acquireLock()).rejects.toThrow("lock is held");
  }
});

test("rejects a Lease claim when the API returns another holder", async () => {
  read.mockReturnValue("token");
  execute.mockImplementation((_command, args) => {
    if (args.includes("PUT"))
      return `${JSON.stringify({
        metadata: { resourceVersion: "2" },
        spec: { holderIdentity: "other-run" },
      })}\n200`;
    return `${JSON.stringify({ metadata: { resourceVersion: "1" }, spec: {} })}\n200`;
  });
  await expect(publicationLock(settings).acquireLock()).rejects.toThrow("lock is held");
});

test("reports renewal failures after releasing the Lease", async () => {
  let lease = { metadata: { resourceVersion: "1" }, spec: {} };
  let renew;
  let failRenew = false;
  read.mockReturnValue("token");
  execute.mockImplementation((_command, args) => {
    if (args.includes("GET") && failRenew) {
      failRenew = false;
      return "{}\n403";
    }
    if (args.includes("PUT"))
      lease = {
        ...JSON.parse(args[args.indexOf("--data-binary") + 1]),
        metadata: { resourceVersion: "2" },
      };
    return `${JSON.stringify(lease)}\n200`;
  });
  const lock = publicationLock({
    ...settings,
    interval: (callback) => {
      renew = callback;
      return 9;
    },
  });
  await lock.acquireLock();
  failRenew = true;
  renew();
  expect(lock.signal.aborted).toBe(true);
  await expect(lock.releaseLock()).rejects.toThrow("API status 403");
  expect(lease.spec.holderIdentity).toBe("");
});

test("reports both renewal and release conflicts", async () => {
  let lease = { metadata: { resourceVersion: "1" }, spec: {} };
  let renew;
  let puts = 0;
  read.mockReturnValue("token");
  execute.mockImplementation((_command, args) => {
    if (args.includes("PUT")) {
      puts += 1;
      if (puts > 1) return "{}\n409";
      lease = {
        ...JSON.parse(args[args.indexOf("--data-binary") + 1]),
        metadata: { resourceVersion: String(puts + 1) },
      };
    }
    return `${JSON.stringify(lease)}\n200`;
  });
  const lock = publicationLock({
    ...settings,
    interval: (callback) => {
      renew = callback;
      return 8;
    },
  });
  await lock.acquireLock();
  renew();
  await expect(lock.releaseLock()).rejects.toMatchObject({
    message: "Publication lock ownership changed",
    errors: [
      expect.objectContaining({ message: "Publication lock ownership changed" }),
      expect.objectContaining({ message: "Publication lock ownership changed" }),
    ],
  });
});

test("reports renewal failure when another actor already cleared the holder", async () => {
  let renew;
  let gets = 0;
  let lease = { metadata: { resourceVersion: "1" }, spec: {} };
  read.mockReturnValue("token");
  execute.mockImplementation((_command, args) => {
    if (args.includes("GET")) {
      gets += 1;
      if (gets === 2) return "{}\n403";
      if (gets === 3) lease = { ...lease, spec: { holderIdentity: "" } };
      return `${JSON.stringify(lease)}\n200`;
    }
    lease = {
      ...JSON.parse(args[args.indexOf("--data-binary") + 1]),
      metadata: { resourceVersion: "2" },
    };
    return `${JSON.stringify(lease)}\n200`;
  });
  const lock = publicationLock({
    ...settings,
    interval: (callback) => {
      renew = callback;
      return 10;
    },
  });
  await lock.acquireLock();
  renew();
  await expect(lock.releaseLock()).rejects.toThrow("API status 403");
});

test.each(["missing", "changed", "conflict"])(
  "stops renewing after a %s Lease update failure",
  async (failure) => {
    let lease = { metadata: { resourceVersion: "1" }, spec: {} };
    let renew;
    let gets = 0;
    let puts = 0;
    read.mockReturnValue("token");
    execute.mockImplementation((_command, args) => {
      if (args.includes("GET")) {
        gets += 1;
        if (gets === 2 && failure === "missing") return "{}\n409";
        if (gets === 2 && failure === "changed")
          return `${JSON.stringify({ ...lease, spec: { holderIdentity: "other-run" } })}\n200`;
        return `${JSON.stringify(lease)}\n200`;
      }
      puts += 1;
      if (puts === 2 && failure === "conflict") return "{}\n409";
      lease = {
        ...JSON.parse(args[args.indexOf("--data-binary") + 1]),
        metadata: { resourceVersion: String(puts + 1) },
      };
      return `${JSON.stringify(lease)}\n200`;
    });
    const lock = publicationLock({
      ...settings,
      interval: (callback) => {
        renew = callback;
        return 11;
      },
    });
    await lock.acquireLock();
    renew();
    await expect(lock.releaseLock()).rejects.toThrow("ownership changed");
  },
);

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
