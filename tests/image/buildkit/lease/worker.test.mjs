import { expect, jest, test } from "@jest/globals";
import updateWorkerLease from "../../../../src/image/buildkit/lease/worker.mjs";

test("updates worker leases for an available holder", () => {
  const lease = { spec: {} };
  const request = jest.fn().mockReturnValue(true);
  expect(updateWorkerLease(lease, "owner", "claim", request)).toBe(true);
  expect(lease.spec).toEqual(
    expect.objectContaining({ holderIdentity: "owner", leaseDurationSeconds: 90 }),
  );
  expect(request).toHaveBeenCalledWith("PUT", lease);
});

test("rejects active holders and actions from another holder", () => {
  jest.useFakeTimers({ now: new Date("2026-01-01T00:00:00.000Z") });
  const request = jest.fn();
  const active = {
    spec: {
      holderIdentity: "owner",
      renewTime: new Date().toISOString(),
      leaseDurationSeconds: 90,
    },
  };
  expect(updateWorkerLease(active, "other", "claim", request)).toBe(false);
  expect(updateWorkerLease(active, "other", "renew", request)).toBe(false);
  expect(request).not.toHaveBeenCalled();
  jest.useRealTimers();
});
test("reclaims expired leases and releases the current holder", () => {
  const request = jest.fn().mockReturnValue(true);
  const lease = {
    spec: {
      holderIdentity: "old-owner",
      renewTime: "2020-01-01T00:00:00.000Z",
      leaseDurationSeconds: 90,
    },
  };
  expect(updateWorkerLease(lease, "owner", "claim", request)).toBe(true);
  expect(updateWorkerLease(lease, "owner", "release", request)).toBe(true);
  expect(lease.spec.holderIdentity).toBe("");
});
