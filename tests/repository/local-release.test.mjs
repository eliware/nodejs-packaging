import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: loadLocalRelease } = await import("../../src/repository/local-release.mjs");

const root = "/virtual/repository";
const activeGeneration = "generation-1";
const catalog = {
  metadata_version: "0.1.0",
  node_major: 26,
  target: { architecture: "x86_64" },
  active_generation: activeGeneration,
  stable: {
    latest: {
      node_version: "26.13.1",
      generation_id: activeGeneration,
      package: {
        name: "eliware-node26",
        sha256: "a".repeat(64),
        path: "el10/x86_64/stable/node.rpm",
      },
    },
  },
};

async function setup(value = catalog) {
  await fs.mkdir(path.join(root, "metadata"), { recursive: true });
  await fs.writeFile(path.join(root, "metadata/catalog.json"), JSON.stringify(value));
  await fs.writeFile(
    path.join(root, "metadata/active-generation.json"),
    JSON.stringify({ generation: activeGeneration }),
  );
}

test("loads matching release metadata and RPM path from local repository", async () => {
  await setup();
  await expect(loadLocalRelease(root, "26.13.1")).resolves.toEqual({
    catalog,
    publishedRelease: catalog.stable.latest,
    generationId: activeGeneration,
    rpmPath: path.join(root, "el10/x86_64/stable/node.rpm"),
  });
});

test.each([
  ["wrong metadata version", { ...catalog, metadata_version: "0.2.0" }, "release contract"],
  ["stale active pointer", { ...catalog, active_generation: "old" }, "pointer do not match"],
  ["wrong package version", catalog, "does not publish eliware-node26 26.14.0"],
  [
    "release generation mismatch",
    { ...catalog, stable: { latest: { ...catalog.stable.latest, generation_id: "old" } } },
    "does not belong to the active repository generation",
  ],
  [
    "invalid RPM checksum",
    {
      ...catalog,
      stable: {
        latest: {
          ...catalog.stable.latest,
          package: { ...catalog.stable.latest.package, sha256: "bad" },
        },
      },
    },
    "does not provide a valid RPM checksum",
  ],
  [
    "empty RPM checksum",
    {
      ...catalog,
      stable: {
        latest: {
          ...catalog.stable.latest,
          package: { ...catalog.stable.latest.package, sha256: "" },
        },
      },
    },
    "does not provide a valid RPM checksum",
  ],
  [
    "invalid RPM path",
    {
      ...catalog,
      stable: {
        latest: {
          ...catalog.stable.latest,
          package: { ...catalog.stable.latest.package, path: "../../outside.rpm" },
        },
      },
    },
    "invalid RPM path",
  ],
  [
    "non-string RPM path",
    {
      ...catalog,
      stable: {
        latest: {
          ...catalog.stable.latest,
          package: { ...catalog.stable.latest.package, path: null },
        },
      },
    },
    "invalid RPM path",
  ],
])("rejects %s", async (_name, value, message) => {
  await setup(value);
  const version = _name === "wrong package version" ? "26.14.0" : "26.13.1";
  await expect(loadLocalRelease(root, version)).rejects.toThrow(message);
});
