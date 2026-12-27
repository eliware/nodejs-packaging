import { expect, jest, test } from "@jest/globals";
import createBuildkitRegistry from "../../../src/image/buildkit/registry.mjs";

const digest = `sha256:${"a".repeat(64)}`;

test("validates image digests returned by the registry", () => {
  expect(createBuildkitRegistry(() => digest).registryDigest("registry/image")).toBe(digest);
  expect(() => createBuildkitRegistry(() => "invalid").registryDigest("registry/image")).toThrow(
    "Registry did not return a valid image digest",
  );
});

test("promotes and verifies the latest image tag", () => {
  const run = jest.fn().mockReturnValue(digest);
  expect(createBuildkitRegistry(run).promoteImage("registry/image", digest)).toBe(digest);
  expect(run).toHaveBeenCalledWith("skopeo", [
    "copy",
    "--all",
    "--preserve-digests",
    `docker://registry/image@${digest}`,
    "docker://registry/image:latest",
  ]);
  expect(() => createBuildkitRegistry(run).promoteImage("registry/image", "invalid")).toThrow(
    "Invalid image digest",
  );
  const mismatch = jest
    .fn()
    .mockReturnValueOnce(digest)
    .mockReturnValueOnce(`sha256:${"b".repeat(64)}`);
  expect(() => createBuildkitRegistry(mismatch).promoteImage("registry/image", digest)).toThrow(
    "does not match",
  );
});

test("verifies the BuildKit digest and promotes the image when requested", () => {
  const run = jest.fn().mockReturnValue(digest);
  const registry = createBuildkitRegistry(run);
  expect(
    registry.verifyBuildkitImage("registry/image", `registry/image:26.15.1`, digest, true),
  ).toBe(digest);
  expect(run).toHaveBeenCalledTimes(1);
  expect(() =>
    registry.verifyBuildkitImage("registry/image", "registry/image:26.15.1", "invalid", true),
  ).toThrow("BuildKit image digest does not match the registry");
  run.mockClear();
  expect(
    registry.verifyBuildkitImage("registry/image", "registry/image:26.15.1", digest, false),
  ).toBe(digest);
  expect(run).toHaveBeenCalledTimes(3);
});
