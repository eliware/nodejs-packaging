import { afterAll, expect, jest, test } from "@jest/globals";
import path from "node:path";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: prepareReleasePlan } = await import("../../../src/conductor/release/plan.mjs");

const consoleLog = jest.spyOn(console, "log").mockImplementation(() => {});
afterAll(() => consoleLog.mockRestore());

async function createOptions(catalog) {
  const repositoryRoot = "/virtual/release-plan";
  await fs.mkdir(path.join(repositoryRoot, "metadata"), { recursive: true });
  catalog.active_generation ??= "generation-1";
  await fs.writeFile(path.join(repositoryRoot, "metadata/catalog.json"), JSON.stringify(catalog));
  await fs.writeFile(
    path.join(repositoryRoot, "metadata/active-generation.json"),
    JSON.stringify({ generation: "generation-1" }),
  );
  return {
    repositoryRoot,
    runId: "run-1",
    getBaseImageDigest: jest.fn(async () => "base-sha256"),
    saveState: jest.fn(async () => {}),
    setStage: jest.fn(),
    discoverNode: jest.fn(async () => ({ node_version: "26.13.1" })),
    discoverNpm: jest.fn(async () => ({ version: "12.2.3" })),
  };
}

const stableRelease = {
  node_version: "26.13.1",
  npm: { version: "12.2.3" },
  image: { base_image_digest: "base-sha256", digest: "image-sha256" },
};

test("plans the current stable release without a rebuild", async () => {
  const options = await createOptions({
    metadata_version: "0.1.0",
    node_major: 26,
    stable: { latest: stableRelease },
    images: [{ node_version: "26.13.1", base_image_digest: "base-sha256", digest: "image-sha256" }],
  });
  const result = await prepareReleasePlan(options);
  expect(result.plan).toEqual(
    expect.objectContaining({
      noOp: true,
      reason: "no-updates",
      buildRpm: false,
      buildImage: false,
    }),
  );
  expect(result.nodeVersion).toBe("26.13.1");
  expect(options.setStage).toHaveBeenCalledWith("upstream-check");
  expect(options.saveState).toHaveBeenCalledWith(
    expect.objectContaining({ node_version: "26.13.1", npm_version: "12.2.3" }),
  );
});

test("uses release image metadata when the image catalog is absent", async () => {
  const options = await createOptions({
    metadata_version: "0.1.0",
    node_major: 26,
    stable: { latest: stableRelease },
  });
  const result = await prepareReleasePlan(options);
  expect(result.plan.reason).toBe("no-updates");
});

test("rejects an incompatible local catalog", async () => {
  const incompatible = await createOptions({ metadata_version: "0.2.0", node_major: 26 });
  await expect(prepareReleasePlan(incompatible)).rejects.toThrow("does not match the Node.js 26");
});

test("rejects an active generation pointer that differs from the catalog", async () => {
  const options = await createOptions({
    metadata_version: "0.1.0",
    node_major: 26,
    active_generation: "different",
  });
  await expect(prepareReleasePlan(options)).rejects.toThrow("pointer do not match");
});

test("rejects an empty stable catalog when no RPM version exists", async () => {
  const options = await createOptions({ metadata_version: "0.1.0", node_major: 26 });
  options.discoverNode.mockResolvedValue({});
  options.discoverNpm.mockResolvedValue({ version: "12.2.3" });
  await expect(prepareReleasePlan(options)).rejects.toThrow("no Node.js RPM is published");
});

test("builds the RPM when npm is newer even without a published image record", async () => {
  const options = await createOptions({
    metadata_version: "0.1.0",
    node_major: 26,
    stable: { latest: { node_version: "26.13.1", npm: { version: "12.2.3" } } },
    images: [],
  });
  options.discoverNpm.mockResolvedValue({ version: "12.2.4" });
  options.getBaseImageDigest.mockResolvedValue("base-sha256-new");
  const result = await prepareReleasePlan(options);
  expect(result.plan).toEqual(
    expect.objectContaining({ npmUpdate: true, buildRpm: true, buildImage: true }),
  );
});
