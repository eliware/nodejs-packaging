import { expect, jest, test } from "@jest/globals";
import runConductorWithBoundary from "../../src/conductor/boundary.mjs";

test("acquires the lock and runs cleanup through the failure boundary", async () => {
  const acquireLock = jest.fn().mockResolvedValue(true);
  const releaseLock = jest.fn();
  const run = jest.fn(async ({ setStage }) => setStage("complete"));
  await runConductorWithBoundary({
    lockPath: "/state/lock",
    acquireLock,
    releaseLock,
    dryRun: false,
    runId: "run-1",
    notifyConductor: jest.fn(),
    run,
  });
  expect(acquireLock).toHaveBeenCalledWith("/state/lock");
  expect(run).toHaveBeenCalledWith({ setStage: expect.any(Function) });
  expect(releaseLock).toHaveBeenCalledWith("/state/lock");
});
