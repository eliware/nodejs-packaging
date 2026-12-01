import { expect, jest, test } from "@jest/globals";
import verifyImageRuntime from "../../../src/image/runtime/check.mjs";

function successfulDocker() {
  return jest.fn((args) => ({
    status: 0,
    stdout: args[args.indexOf("--entrypoint") + 1] === "node" ? "v26.13.1\n" : "12.2.3\n",
    stderr: "",
  }));
}

test("runs Node.js, npm, and npx checks in order", () => {
  const runDocker = successfulDocker();
  expect(() =>
    verifyImageRuntime({
      runDocker,
      image: "node:26.13.1",
      version: "26.13.1",
      npmVersion: "12.2.3",
    }),
  ).not.toThrow();
  expect(runDocker.mock.calls.map(([args]) => args[args.indexOf("--entrypoint") + 1])).toEqual([
    "node",
    "npm",
    "npx",
  ]);
});

test.each([
  [
    "node",
    { status: 1, stdout: "", stderr: "node failed" },
    "image runtime check failed: node failed",
  ],
  ["node", { status: 0, stdout: "wrong\n", stderr: "" }, "image runtime check failed: wrong"],
  ["npm", { status: 1, stdout: "", stderr: "npm failed" }, "npm runtime check failed: npm failed"],
  ["npx", { status: 0, stdout: "wrong\n", stderr: "" }, "npx runtime check failed: wrong"],
])("reports a failed %s smoke check", (failedCommand, failure, message) => {
  const runDocker = (args) => {
    const command = args[args.indexOf("--entrypoint") + 1];
    if (command === failedCommand) return failure;
    return {
      status: 0,
      stdout: command === "node" ? "v26.13.1\n" : "12.2.3\n",
      stderr: "",
    };
  };
  expect(() =>
    verifyImageRuntime({
      runDocker,
      image: "node:26.13.1",
      version: "26.13.1",
      npmVersion: "12.2.3",
    }),
  ).toThrow(message);
});
