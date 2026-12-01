import { expect, test } from "@jest/globals";
import redactCapturedResult from "../../../../src/conductor/commands/capture/redact.mjs";

test("preserves result fields when it transforms captured output", () => {
  const result = redactCapturedResult(
    { code: 0, stdout: "plain output", stderr: "plain warning", command: "node" },
    {},
  );
  expect(result).toEqual({
    code: 0,
    stdout: "plain output",
    stderr: "plain warning",
    command: "node",
  });
});
