import { expect, jest, test } from "@jest/globals";

const rollback = jest.fn().mockResolvedValue("generation-1");
jest.unstable_mockModule("../../../src/publish/rollback/cli.mjs", () => ({ default: rollback }));
const { default: main } = await import("../../../src/publish/rollback/entrypoint.mjs");

test("reports a successful restore", async () => {
  const output = { log: jest.fn(), error: jest.fn() };
  await main(["--generation", "generation-1"], {}, output);
  expect(rollback).toHaveBeenCalledWith(["--generation", "generation-1"], {});
  expect(output.log).toHaveBeenCalledWith("Restored generation-1");
});

test("reports a failed restore and rethrows the error", async () => {
  const oldStatus = process.exitCode;
  const output = { log: jest.fn(), error: jest.fn() };
  const error = new Error("rollback failed");
  rollback.mockRejectedValueOnce(error);
  try {
    await expect(main([], {}, output)).rejects.toBe(error);
    expect(output.error).toHaveBeenCalledWith("rollback failed");
  } finally {
    process.exitCode = oldStatus;
  }
});
