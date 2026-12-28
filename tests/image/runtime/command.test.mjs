import { expect, jest, test } from "@jest/globals";
import verifyRuntimeCommand from "../../../src/image/runtime/command.mjs";

test("runs one runtime command and checks its version", () => {
  const runDocker = jest.fn(() => ({ status: 0, stdout: "12.2.3\n", stderr: "" }));
  expect(() => verifyRuntimeCommand(runDocker, "node-image", "npm", "12.2.3")).not.toThrow();
  expect(runDocker).toHaveBeenCalledWith(
    ["run", "--rm", "--entrypoint", "npm", "node-image", "--version"],
    { encoding: "utf8" },
    false,
  );
});
