import { expect, jest, test } from "@jest/globals";
import recoverNoOpRelease from "../../../src/conductor/release/no-op.mjs";

test("commits repository recovery before promoting latest and notifying", async () => {
  const runNode = jest.fn(async () => {});
  const notifyConductor = jest.fn();
  const saveState = jest.fn();
  const stages = [];
  await recoverNoOpRelease({
    release: { node_version: "26.15.1" },
    npmRelease: { version: "12.2.3" },
    runId: "run-1",
    nodeVersion: "26.15.1",
    repositoryRoot: "/stage/repository",
    liveRepositoryRoot: "/live/repository",
    runNode,
    saveState,
    notifyConductor,
    setStage: (stage) => stages.push(stage),
  });
  expect(runNode.mock.calls).toEqual([
    [
      "bin/commit-publish-repository.mjs",
      [],
      {
        NODEJS_REPOSITORY_ROOT: "/stage/repository",
        NODEJS_LIVE_REPOSITORY_ROOT: "/live/repository",
      },
    ],
    ["bin/build-image.mjs", ["--version", "26.15.1", "--publish-latest"]],
  ]);
  expect(stages).toEqual(["repository-commit-push", "image-latest"]);
  expect(saveState).toHaveBeenCalledWith(
    expect.objectContaining({ run_id: "run-1", stage: "complete", node_version: "26.15.1" }),
  );
  expect(notifyConductor).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "No updates available",
      fields: expect.arrayContaining([
        { name: "Run", value: "run-1" },
        { name: "Node.js", value: "26.15.1" },
        { name: "npm", value: "12.2.3" },
      ]),
    }),
  );
});

test("does not promote latest when repository recovery fails", async () => {
  const runNode = jest.fn().mockRejectedValueOnce(new Error("push failed"));
  const notifyConductor = jest.fn();
  await expect(
    recoverNoOpRelease({
      release: { node_version: "26.15.1" },
      npmRelease: { version: "12.2.3" },
      runId: "run-1",
      nodeVersion: "26.15.1",
      repositoryRoot: "/stage/repository",
      runNode,
      saveState: jest.fn(),
      notifyConductor,
      setStage: jest.fn(),
    }),
  ).rejects.toThrow("push failed");
  expect(runNode).toHaveBeenCalledTimes(1);
  expect(notifyConductor).not.toHaveBeenCalled();
});
