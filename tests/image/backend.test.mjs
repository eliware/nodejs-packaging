import { expect, jest, test } from "@jest/globals";
import runImageBackend from "../../src/image/backend.mjs";

test("runs only the selected image backend", async () => {
  const buildBuildkit = jest.fn(async () => "buildkit");
  const buildDocker = jest.fn(async () => "docker");
  await expect(runImageBackend({ backend: "buildkit", buildBuildkit, buildDocker })).resolves.toBe(
    "buildkit",
  );
  expect(buildBuildkit).toHaveBeenCalledTimes(1);
  expect(buildDocker).not.toHaveBeenCalled();
  await expect(runImageBackend({ backend: "docker", buildBuildkit, buildDocker })).resolves.toBe(
    "docker",
  );
});
