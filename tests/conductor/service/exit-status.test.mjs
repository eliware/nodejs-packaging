import { expect, test } from "@jest/globals";
import setServiceExitStatus from "../../../src/conductor/service/exit-status.mjs";

test("sets a failed process status when the service fails", () => {
  process.exitCode = 0;
  setServiceExitStatus(false);
  expect(process.exitCode).toBe(1);
  process.exitCode = 0;
});

test("preserves the process status when the service succeeds", () => {
  process.exitCode = 0;
  setServiceExitStatus(true);
  expect(process.exitCode).toBe(0);
});
