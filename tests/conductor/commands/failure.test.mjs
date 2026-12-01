import { expect, test } from "@jest/globals";
import createProcessFailure from "../../../src/conductor/commands/failure.mjs";

test("constructs an Error instance for a process failure", () => {
  const failure = createProcessFailure({
    command: "node",
    code: 7,
    signal: null,
    failureDetail: ": unsafe input",
  });
  expect(failure).toBeInstanceOf(Error);
  expect(failure.name).toBe("Error");
});
