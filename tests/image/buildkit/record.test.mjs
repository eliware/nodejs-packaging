import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: saveBuildkitRecord } = await import("../../../src/image/buildkit/record.mjs");

test("creates and saves the BuildKit image record", async () => {
  const createRecord = jest.fn(() => ({ repository: "registry/image" }));
  const save = jest.fn(async () => {});
  const resolveOutputPath = jest.fn(() => "/artifacts/image");
  const input = {
    args: new Map(),
    root: "/project",
    version: "26.15.1",
    target: { image: "registry/image" },
    pushImage: true,
    publishedRelease: { source: { sha256: "source" } },
    baseImage: "base",
    baseDigest: "sha256:base",
    configDigest: "sha256:config",
    registryDigest: "sha256:registry",
  };
  await expect(
    saveBuildkitRecord(input, { createRecord, save, resolveOutputPath }),
  ).resolves.toEqual({
    repository: "registry/image",
  });
  expect(createRecord).toHaveBeenCalledWith({
    target: input.target,
    pushImage: true,
    version: "26.15.1",
    publishedRelease: input.publishedRelease,
    baseImage: "base",
    baseDigest: "sha256:base",
    inspect: { Id: "sha256:config" },
    registryDigest: "sha256:registry",
  });
  expect(resolveOutputPath).toHaveBeenCalledWith(input.args, "/project", "26.15.1");
  expect(save).toHaveBeenCalledWith("/artifacts/image", { repository: "registry/image" });
});

test("uses the default record writer and output path", async () => {
  const output = "/virtual/buildkit-record";
  await fs.mkdir(output, { recursive: true });
  const stdout = jest.spyOn(process.stdout, "write").mockImplementation(() => true);
  try {
    const record = await saveBuildkitRecord({
      args: new Map([["output", output]]),
      root: "/project",
      version: "26.15.1",
      target: { image: "registry/image" },
      pushImage: false,
      publishedRelease: {
        source: { sha256: "source" },
        package: { sha256: "package" },
        generation_id: "generation",
      },
      baseImage: "base",
      baseDigest: "sha256:base",
      configDigest: "sha256:config",
      registryDigest: null,
    });
    expect(JSON.parse(await fs.readFile(path.join(output, "image.json"), "utf8"))).toEqual(record);
    expect(stdout).toHaveBeenCalled();
  } finally {
    stdout.mockRestore();
  }
});
