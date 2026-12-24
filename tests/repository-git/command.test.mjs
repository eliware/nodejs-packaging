import { expect, jest, test } from "@jest/globals";
import createRepositoryGitCommand from "../../src/repository-git/command.mjs";

test("runs Git in the repository and returns the result", () => {
  expect(createRepositoryGitCommand("/repo")).toBeInstanceOf(Function);
  const run = jest.fn(() => ({ status: 0, stdout: "ok", stderr: "" }));
  expect(createRepositoryGitCommand("/repo", run)(["status"])).toEqual({
    status: 0,
    stdout: "ok",
    stderr: "",
  });
  expect(run).toHaveBeenCalledWith("git", ["status"], {
    cwd: "/repo",
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
});

test("throws Git errors and reports failed commands", () => {
  const failure = new Error("spawn failed");
  expect(() => createRepositoryGitCommand("/repo", () => ({ error: failure }))(["status"])).toThrow(
    failure,
  );
  expect(() =>
    createRepositoryGitCommand("/repo", () => ({ status: 1, stderr: "denied" }))(["push"]),
  ).toThrow("git push failed: denied");
});
