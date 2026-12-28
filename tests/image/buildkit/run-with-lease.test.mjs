import { expect, jest, test } from "@jest/globals";
import runWithBuildkitLease from "../../../src/image/buildkit/run-with-lease.mjs";

test("runs a task and releases its worker lease", async () => {
  const lease = jest.fn().mockReturnValue(true);
  const interval = jest.fn(() => 1);
  const clear = jest.fn();
  await expect(
    runWithBuildkitLease(
      async (host, signal) => [host, signal.aborted],
      "worker",
      lease,
      interval,
      clear,
    ),
  ).resolves.toEqual(["worker", false]);
  expect(lease.mock.calls).toEqual([["release"]]);
  expect(clear).toHaveBeenCalledWith(1);
});

test("rejects a pending task after lease renewal fails", async () => {
  let renew;
  const lease = jest.fn((action) => action !== "renew");
  const result = runWithBuildkitLease(
    () => {
      renew();
      return new Promise(() => {});
    },
    "worker",
    lease,
    (callback) => {
      renew = callback;
      return 2;
    },
    jest.fn(),
  );
  await expect(result).rejects.toThrow("BuildKit Lease ownership changed");
  expect(lease.mock.calls).toEqual([["renew"]]);
});
