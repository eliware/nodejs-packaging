import { expect, jest, test } from "@jest/globals";

const execute = jest.fn();
const read = jest.fn();
jest.unstable_mockModule("node:child_process", () => ({ execFileSync: execute }));
jest.unstable_mockModule("node:fs", () => ({ readFileSync: read }));
const { default: builderLease } = await import("../../../src/image/buildkit/lease.mjs");

test("claims, renews and releases using resource versions", () => {
  let lease = { metadata: { resourceVersion: "42" }, spec: {} };
  read.mockReturnValue("token\n");
  execute.mockImplementation((_command, args, options) => {
    expect(options.input).toBe("Authorization: Bearer token\n");
    if (args.includes("PUT")) lease = JSON.parse(args[args.indexOf("--data-binary") + 1]);
    return JSON.stringify(lease) + "\n200";
  });
  const action = builderLease("buildkit-1", "owner");
  expect(action("claim")).toBe(true);
  expect(lease.spec).toEqual(
    expect.objectContaining({
      holderIdentity: "owner",
      leaseDurationSeconds: 90,
    }),
  );
  expect(lease.metadata.resourceVersion).toBe("42");
  expect(action("claim")).toBe(false);
  expect(builderLease("buildkit-1", "other")("renew")).toBe(false);
  expect(action("renew")).toBe(true);
  expect(action("release")).toBe(true);
  expect(lease.spec.holderIdentity).toBe("");
});

test("handles conflicts and API errors", () => {
  const readToken = jest.fn().mockReturnValue("token");
  const request = jest
    .fn()
    .mockReturnValueOnce("{}\n200")
    .mockReturnValueOnce("{}\n409")
    .mockReturnValueOnce("{}\n403");
  const action = builderLease("buildkit-2", "owner", {
    read: readToken,
    execute: request,
    directory: "/credentials",
  });
  expect(action("claim")).toBe(false);
  expect(readToken).toHaveBeenCalledWith("/credentials/token", "utf8");
  expect(() => action("claim")).toThrow("Lease API status 403");
});

test("reclaims an expired worker Lease", () => {
  let lease = {
    metadata: { resourceVersion: "42" },
    spec: {
      holderIdentity: "stopped-owner",
      acquireTime: "2020-01-01T00:00:00.000Z",
      renewTime: "2020-01-01T00:00:00.000Z",
      leaseDurationSeconds: 90,
    },
  };
  read.mockReturnValue("token\n");
  execute.mockImplementation((_command, args) => {
    if (args.includes("PUT")) lease = JSON.parse(args[args.indexOf("--data-binary") + 1]);
    return `${JSON.stringify(lease)}\n200`;
  });
  expect(builderLease("buildkit-1", "new-owner")("claim")).toBe(true);
  expect(lease.spec.holderIdentity).toBe("new-owner");
});

test("does not claim a worker Lease without expiry evidence", () => {
  const lease = { metadata: { resourceVersion: "42" }, spec: { holderIdentity: "unknown-owner" } };
  read.mockReturnValue("token\n");
  execute.mockReturnValue(`${JSON.stringify(lease)}\n200`);
  expect(builderLease("buildkit-1", "new-owner")("claim")).toBe(false);
});
