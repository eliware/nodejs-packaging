import { expect, jest, test } from "@jest/globals";

const runDocker = jest.fn();
const publishImage = jest.fn();
jest.unstable_mockModule("../../../src/image/docker.mjs", () => ({ default: runDocker }));
jest.unstable_mockModule("../../../src/image/publish.mjs", () => ({ default: publishImage }));
const { default: publishLatestImage } = await import("../../../src/image/publish/latest.mjs");

const digest = `sha256:${"a".repeat(64)}`;

test("updates latest after the versioned image has been published", async () => {
  publishImage.mockResolvedValue(digest);
  await expect(
    publishLatestImage(
      "ghcr.io/eliware/centos10-node26:26.13.1",
      "ghcr.io/eliware/centos10-node26",
      digest,
    ),
  ).resolves.toBe(digest);
  expect(runDocker).toHaveBeenCalledWith(["pull", "ghcr.io/eliware/centos10-node26:26.13.1"], {
    stdio: "inherit",
  });
  expect(runDocker).toHaveBeenCalledWith(
    ["tag", "ghcr.io/eliware/centos10-node26:26.13.1", "ghcr.io/eliware/centos10-node26:latest"],
    { stdio: "inherit" },
  );
  expect(publishImage).toHaveBeenCalledWith("ghcr.io/eliware/centos10-node26:latest");
});

test("rejects a latest tag that points to another digest", async () => {
  publishImage.mockResolvedValueOnce("sha256:other");
  await expect(
    publishLatestImage(
      "ghcr.io/eliware/centos10-node26:26.13.1",
      "ghcr.io/eliware/centos10-node26",
      digest,
    ),
  ).rejects.toThrow("latest image digest sha256:other does not match");
});
