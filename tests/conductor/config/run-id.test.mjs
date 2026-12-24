import { expect, test } from "@jest/globals";
import createConductorRunId from "../../../src/conductor/config/run-id.mjs";

test("builds a run ID from the timestamp and UUID", () => {
  expect(createConductorRunId()).toMatch(/^\d+-[a-f\d]{8}$/);
  expect(createConductorRunId(new Date("2026-01-02T03:04:05.006Z"), "12345678-abcd")).toBe(
    "20260102030405006-12345678",
  );
});
