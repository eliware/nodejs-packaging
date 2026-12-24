import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: waitForPublishedRelease } =
  await import("../../../../src/conductor/runtime/release/wait.mjs");

test("checks the local catalog after publishing", async () => {
  const repositoryRoot = "/virtual/release-wait";
  await fs.mkdir(path.join(repositoryRoot, "metadata"), { recursive: true });
  await fs.writeFile(
    path.join(repositoryRoot, "metadata/catalog.json"),
    JSON.stringify({ stable: { latest: { node_version: "26.13.1", npm: { version: "12.2.3" } } } }),
  );
  await expect(
    waitForPublishedRelease({ repositoryRoot }, "26.13.1", "12.2.3"),
  ).resolves.toBeUndefined();
  await expect(waitForPublishedRelease({ repositoryRoot }, "26.13.1", "12.2.4")).rejects.toThrow(
    "local catalog does not contain",
  );
});
