import path from "node:path";
import { expect, test } from "@jest/globals";
import liveRepositorySettings from "../../src/repository-git/live-settings.mjs";

test("resolves the optional live repository checkout", () => {
  expect(liveRepositorySettings()).toHaveProperty("liveRepositoryRoot");
  expect(liveRepositorySettings({})).toEqual({ liveRepositoryRoot: null });
  expect(liveRepositorySettings({ NODEJS_LIVE_REPOSITORY_ROOT: "/live-repo" })).toEqual({
    liveRepositoryRoot: path.resolve("/live-repo"),
  });
});
