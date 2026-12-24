import { expect, jest, test } from "@jest/globals";
import pullLiveRepository from "../../src/repository-git/pull-live.mjs";

test("pulls the published branch into the live checkout with fast-forward-only behavior", () => {
  const run = jest.fn(() => ({ status: 0, stdout: "updated", stderr: "" }));
  const stdout = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    pullLiveRepository("/virtual/live", run);
    expect(run).toHaveBeenCalledWith(
      "git",
      ["pull", "--ff-only"],
      expect.objectContaining({ cwd: "/virtual/live" }),
    );
    expect(stdout).toHaveBeenCalledWith("updated");
  } finally {
    stdout.mockRestore();
    log.mockRestore();
  }
});

test("reports a failed live pull", () => {
  expect(() =>
    pullLiveRepository("/virtual/live", () => ({ status: 1, stdout: "", stderr: "diverged" })),
  ).toThrow("git pull failed: diverged");
});

test("uses command output when Git reports no error text", () => {
  expect(() =>
    pullLiveRepository("/virtual/live", () => ({ status: 1, stdout: "diverged", stderr: "" })),
  ).toThrow("git pull failed: diverged");
});

test("reports a Git process error", () => {
  expect(() =>
    pullLiveRepository("/virtual/live", () => ({ error: new Error("git missing") })),
  ).toThrow("git missing");
});

test("accepts successful output without writing output", () => {
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    expect(() =>
      pullLiveRepository("/virtual/live", () => ({ status: 0, stdout: "", stderr: "" })),
    ).not.toThrow();
  } finally {
    log.mockRestore();
  }
});
