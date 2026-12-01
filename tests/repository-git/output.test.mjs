import { expect, jest, test } from "@jest/globals";
import writeRepositoryOutput from "../../src/repository-git/output.mjs";

test("writes commit and push output and reports the published generation", () => {
  const write = jest.fn();
  const log = jest.fn();
  writeRepositoryOutput(
    { commitOutput: "commit output", pushOutput: "push output", generation: "generation-1" },
    write,
    log,
  );
  expect(write).toHaveBeenNthCalledWith(1, "commit output");
  expect(write).toHaveBeenNthCalledWith(2, "push output");
  expect(log).toHaveBeenCalledWith("[repo-git] pushed generation generation-1");
});

test("uses standard output and logging by default", () => {
  const write = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    writeRepositoryOutput({ commitOutput: "commit output", generation: "generation-2" });
    writeRepositoryOutput({ pushOutput: "push output", generation: "generation-3" });
    expect(write).toHaveBeenCalledWith("commit output");
    expect(write).toHaveBeenCalledWith("push output");
    expect(log).toHaveBeenCalledWith("[repo-git] pushed generation generation-2");
  } finally {
    write.mockRestore();
    log.mockRestore();
  }
});
