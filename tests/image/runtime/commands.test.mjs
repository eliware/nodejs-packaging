import { expect, jest, test } from "@jest/globals";
import createBaseImageCommands from "../../../src/image/runtime/commands.mjs";

test("adapts image commands for visible and captured Docker output", async () => {
  const runDocker = jest.fn(async () => ({ stdout: "captured" }));
  const commands = createBaseImageCommands(runDocker);
  await commands.runCommand("docker", ["pull", "centos"]);
  await expect(commands.runCommandCapture("docker", ["inspect", "centos"])).resolves.toEqual({
    stdout: "captured",
  });
  expect(runDocker).toHaveBeenNthCalledWith(1, ["pull", "centos"], { stdio: "inherit" });
  expect(runDocker).toHaveBeenNthCalledWith(2, ["inspect", "centos"], { encoding: "utf8" });
});
