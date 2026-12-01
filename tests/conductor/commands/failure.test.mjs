import { expect, test } from "@jest/globals";
import createProcessFailure from "../../../src/conductor/commands/failure.mjs";

test("constructs an error from process exit details", () => {
  expect(
    createProcessFailure({
      command: "node",
      code: 7,
      signal: null,
      failureDetail: ": unsafe input",
    }),
  ).toEqual(
    expect.objectContaining({
      name: "Error",
      message: "node exited with code 7 : unsafe input",
    }),
  );
});

test("uses a configured failure name for signal exits", () => {
  expect(
    createProcessFailure({
      command: "node",
      code: null,
      signal: "SIGTERM",
      failureDetail: "",
      failureName: "image build",
    }).message,
  ).toBe("image build exited with code signal SIGTERM");
});
