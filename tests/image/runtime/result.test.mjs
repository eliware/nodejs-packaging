import { expect, test } from "@jest/globals";
import verifyRuntimeResult from "../../../src/image/runtime/result.mjs";

test("accepts a successful command with the expected version", () => {
  expect(() =>
    verifyRuntimeResult("node", { status: 0, stdout: "v26.13.1\n" }, "v26.13.1"),
  ).not.toThrow();
});

test.each([
  [
    "node",
    { status: 1, stdout: "", stderr: "node failed" },
    "v26.13.1",
    "image runtime check failed: node failed",
  ],
  [
    "npm",
    { status: 0, stdout: "wrong\n", stderr: "" },
    "12.2.3",
    "npm runtime check failed: wrong\n",
  ],
  [
    "npx",
    { status: 0, stdout: "", stderr: "npx failed" },
    "12.2.3",
    "npx runtime check failed: npx failed",
  ],
])("reports invalid %s results", (command, result, expectedVersion, message) => {
  expect(() => verifyRuntimeResult(command, result, expectedVersion)).toThrow(message);
});
