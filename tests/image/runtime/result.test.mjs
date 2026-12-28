import { expect, test } from "@jest/globals";
import verifyRuntimeResult from "../../../src/image/runtime/result.mjs";

test("accepts a successful command with the expected version", () => {
  expect(() =>
    verifyRuntimeResult("node", { status: 0, stdout: "v26.13.1\n" }, "v26.13.1"),
  ).not.toThrow();
});

test.each([
  [
    "npx",
    { status: 0, stdout: "", stderr: "npx failed" },
    "12.2.3",
    "npx runtime check failed: npx failed",
  ],
])("reports invalid %s results", (command, result, expectedVersion, message) => {
  expect(() => verifyRuntimeResult(command, result, expectedVersion)).toThrow(message);
});
