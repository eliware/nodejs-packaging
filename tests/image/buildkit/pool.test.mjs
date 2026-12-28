import { expect, jest, test } from "@jest/globals";

const leaseFactory = jest.fn();
jest.unstable_mockModule("../../../src/image/buildkit/lease.mjs", () => ({
  default: leaseFactory,
}));
const { default: withBuilder } = await import("../../../src/image/buildkit/pool.mjs");

test("waits for a worker and releases it after success", async () => {
  jest.useFakeTimers();
  const lease = jest.fn().mockReturnValue(true);
  leaseFactory
    .mockReturnValueOnce(() => false)
    .mockReturnValueOnce(() => false)
    .mockReturnValueOnce(() => false)
    .mockReturnValue(lease);
  const task = jest.fn(async (host, signal) => {
    expect(host).toBe("tcp://buildkit-1.arc-build.svc:1234");
    expect(signal.aborted).toBe(false);
    return "result";
  });
  try {
    const result = withBuilder(task);
    await jest.advanceTimersByTimeAsync(5000);
    await expect(result).resolves.toBe("result");
    expect(lease.mock.calls).toEqual([["claim"], ["release"]]);
  } finally {
    jest.useRealTimers();
  }
});

test("aborts on renewal failure and keeps the lease for recovery", async () => {
  let renew;
  const lease = jest.fn((action) => action === "claim");
  const clear = jest.fn();
  await expect(
    withBuilder(
      async (_host, signal) => {
        renew();
        expect(signal.aborted).toBe(true);
      },
      {
        leaseFactory: () => lease,
        interval: (callback) => {
          renew = callback;
          return 1;
        },
        clear,
      },
    ),
  ).rejects.toThrow("Lease ownership changed");
  expect(lease.mock.calls).toEqual([["claim"], ["renew"]]);
  expect(clear).toHaveBeenCalledWith(1);
});

test("stops waiting for a build after renewal fails", async () => {
  let renew;
  const lease = jest.fn((action) => action !== "renew");
  const task = jest.fn(() => {
    renew();
    return new Promise(() => {});
  });
  await expect(
    withBuilder(task, {
      leaseFactory: () => lease,
      interval: (callback) => {
        renew = callback;
        return 2;
      },
      clear: jest.fn(),
    }),
  ).rejects.toThrow("BuildKit Lease ownership changed");
});

test("renews the reservation while the build runs", async () => {
  let renew;
  const lease = jest.fn().mockReturnValue(true);
  await withBuilder(
    async () => {
      renew();
    },
    {
      leaseFactory: () => lease,
      interval: (callback) => {
        renew = callback;
      },
      clear: jest.fn(),
    },
  );
  expect(lease.mock.calls).toEqual([["claim"], ["renew"], ["release"]]);
});

test("releases the worker after a build task fails", async () => {
  const lease = jest.fn(() => true);
  await expect(
    withBuilder(
      async () => {
        throw new Error("build failed");
      },
      { leaseFactory: () => lease, interval: () => 1, clear: jest.fn() },
    ),
  ).rejects.toThrow("build failed");
  expect(lease.mock.calls).toEqual([["claim"], ["release"]]);
});

test("preserves the build error when releasing its failed worker also fails", async () => {
  const lease = jest.fn((action) => {
    if (action === "release") throw new Error("release unavailable");
    return true;
  });
  await expect(
    withBuilder(
      async () => {
        throw new Error("build failed");
      },
      { leaseFactory: () => lease, interval: () => 1, clear: jest.fn() },
    ),
  ).rejects.toMatchObject({
    message: "BuildKit task and Lease release both failed",
    errors: [
      expect.objectContaining({ message: "build failed" }),
      expect.objectContaining({ message: "release unavailable" }),
    ],
  });
  expect(lease).toHaveBeenCalledWith("release");
});

test("keeps the lease after renewal failure and releases it after a build failure", async () => {
  let renew;
  const lease = jest.fn((action) => {
    if (action === "renew") throw new Error("API unavailable");
    return true;
  });
  await expect(
    withBuilder(
      async () => {
        renew();
      },
      {
        leaseFactory: () => lease,
        interval: (callback) => {
          renew = callback;
        },
        clear: jest.fn(),
      },
    ),
  ).rejects.toThrow("API unavailable");
  expect(lease).not.toHaveBeenCalledWith("release");
  const failedBuildLease = jest.fn(() => true);
  await expect(
    withBuilder(
      async () => {
        throw new Error("build failed");
      },
      {
        leaseFactory: () => failedBuildLease,
        interval: () => 1,
        clear: jest.fn(),
      },
    ),
  ).rejects.toThrow("build failed");
  expect(failedBuildLease.mock.calls).toEqual([["claim"], ["release"]]);
});

test("fails when no worker is free or release loses ownership", async () => {
  await expect(
    withBuilder(jest.fn(), {
      leaseFactory: () => () => false,
      sleep: jest.fn(),
    }),
  ).rejects.toThrow("No BuildKit worker");
  await expect(
    withBuilder(async () => {}, {
      leaseFactory: () => (action) => action === "claim",
      interval: () => 1,
      clear: jest.fn(),
    }),
  ).rejects.toThrow("Lease ownership changed");
});
