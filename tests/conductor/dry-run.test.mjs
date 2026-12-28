import { expect, test } from "@jest/globals";
import formatDryRunStatus from "../../src/conductor/dry-run.mjs";

test("formats dry-run status for no-op and build plans", () => {
  expect(formatDryRunStatus({ noOp: true })).toBe("[conductor] dry-run passed; no build is needed");
  expect(formatDryRunStatus({ buildRpm: true, buildImage: false })).toBe(
    "[conductor] dry-run passed; would build RPM=true and image=false",
  );
});
