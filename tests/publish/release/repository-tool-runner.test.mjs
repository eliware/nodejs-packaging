import { expect, jest, test } from "@jest/globals";
import createRepositoryToolRunner from "../../../src/publish/release/repository-tool-runner.mjs";

test("binds repository tool calls to the staging root and output list", async () => {
  const run = jest.fn(async () => ({ status: 0 }));
  const output = [];
  const runTool = createRepositoryToolRunner({ stagingRoot: "/staging", output, run });
  await expect(runTool("gpg", ["--version"], { GNUPGHOME: "/keys" })).resolves.toEqual({
    status: 0,
  });
  expect(run).toHaveBeenCalledWith({
    command: "gpg",
    args: ["--version"],
    extraEnv: { GNUPGHOME: "/keys" },
    stagingRoot: "/staging",
    output,
  });
});
