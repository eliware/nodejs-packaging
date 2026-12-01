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
