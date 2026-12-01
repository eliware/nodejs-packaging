import { expect, test } from "@jest/globals";
import parseConductorMode from "../../../src/conductor/config/mode.mjs";

test.each([
  ["--dry-run", { dryRun: true }],
  ["--wet-run", { dryRun: false }],
])("parses conductor mode %s", (mode, expected) => {
  expect(parseConductorMode([mode])).toEqual(expected);
});

test("rejects unsupported conductor modes", () => {
  expect(() => parseConductorMode(["--resume"])).toThrow(
    "choose exactly one conductor mode: --dry-run or --wet-run",
  );
  expect(() => parseConductorMode([])).toThrow(
    "choose exactly one conductor mode: --dry-run or --wet-run",
  );
});
