import { expect, jest, test } from "@jest/globals";

const runDocker = jest.fn();
const publishImage = jest.fn();
const promoteImage = jest.fn();
const registryDigest = jest.fn();
jest.unstable_mockModule("../../../src/image/buildkit/registry.mjs", () => ({
  default: () => ({ promoteImage, registryDigest }),
}));
jest.unstable_mockModule("../../../src/image/buildkit/tools.mjs", () => ({
  default: () => ({ runImageTool: jest.fn() }),
}));
jest.unstable_mockModule("../../../src/image/docker.mjs", () => ({ default: runDocker }));
jest.unstable_mockModule("../../../src/image/publish.mjs", () => ({ default: publishImage }));
const { default: publishLatestImage } = await import("../../../src/image/publish/latest.mjs");

const digest = `sha256:${"a".repeat(64)}`;

test("promotes the registry digest through BuildKit without Docker", async () => {
  const previous = process.env.NODEJS_IMAGE_BACKEND;
  process.env.NODEJS_IMAGE_BACKEND = "buildkit";
  promoteImage.mockReturnValue(digest);
  registryDigest.mockReturnValue(digest);
  try {
    await expect(publishLatestImage("image:version", "image", digest)).resolves.toBe(digest);
    expect(promoteImage).toHaveBeenCalledWith("image", digest);
  } finally {
    if (previous === undefined) delete process.env.NODEJS_IMAGE_BACKEND;
    else process.env.NODEJS_IMAGE_BACKEND = previous;
  }
});

test("rejects stale BuildKit version tags before promoting latest", async () => {
  const previous = process.env.NODEJS_IMAGE_BACKEND;
  process.env.NODEJS_IMAGE_BACKEND = "buildkit";
  promoteImage.mockClear();
  registryDigest.mockReturnValue("sha256:stale");
  try {
    await expect(publishLatestImage("image:version", "image", digest)).rejects.toThrow(
      `versioned image digest does not match ${digest}`,
    );
    expect(promoteImage).not.toHaveBeenCalled();
  } finally {
    if (previous === undefined) delete process.env.NODEJS_IMAGE_BACKEND;
    else process.env.NODEJS_IMAGE_BACKEND = previous;
  }
});

test("updates latest after the versioned image has been published", async () => {
  runDocker.mockReturnValueOnce({ status: 0 }).mockReturnValueOnce({
    stdout: JSON.stringify([{ RepoDigests: [`ghcr.io/eliware/centos10-node26@${digest}`] }]),
  });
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
    ["image", "inspect", "ghcr.io/eliware/centos10-node26:26.13.1"],
    { encoding: "utf8" },
  );
  expect(runDocker).toHaveBeenCalledWith(
    ["tag", "ghcr.io/eliware/centos10-node26:26.13.1", "ghcr.io/eliware/centos10-node26:latest"],
    { stdio: "inherit" },
  );
  expect(publishImage).toHaveBeenCalledWith("ghcr.io/eliware/centos10-node26:latest");
});

test("rejects a latest tag that points to another digest", async () => {
  runDocker.mockReturnValueOnce({ status: 0 }).mockReturnValueOnce({
    stdout: JSON.stringify([{ RepoDigests: [`ghcr.io/eliware/centos10-node26@${digest}`] }]),
  });
  publishImage.mockResolvedValueOnce("sha256:other");
  await expect(
    publishLatestImage(
      "ghcr.io/eliware/centos10-node26:26.13.1",
      "ghcr.io/eliware/centos10-node26",
      digest,
    ),
  ).rejects.toThrow("latest image digest sha256:other does not match");
});

test("rejects a version tag that does not match the catalog digest", async () => {
  runDocker.mockReturnValueOnce({ status: 0 }).mockReturnValueOnce({
    stdout: JSON.stringify([{ RepoDigests: ["ghcr.io/eliware/centos10-node26@sha256:other"] }]),
  });
  await expect(
    publishLatestImage(
      "ghcr.io/eliware/centos10-node26:26.13.1",
      "ghcr.io/eliware/centos10-node26",
      digest,
    ),
  ).rejects.toThrow(`versioned image digest does not match ${digest}`);
});

test("rejects an inspected image without registry digests", async () => {
  runDocker.mockReturnValueOnce({ status: 0 }).mockReturnValueOnce({ stdout: "[{}]" });
  await expect(
    publishLatestImage(
      "ghcr.io/eliware/centos10-node26:26.13.1",
      "ghcr.io/eliware/centos10-node26",
      digest,
    ),
  ).rejects.toThrow(`versioned image digest does not match ${digest}`);
});
