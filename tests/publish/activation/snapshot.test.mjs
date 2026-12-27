import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: createActivationSnapshot } =
  await import("../../../src/publish/activation/snapshot.mjs");

test("coordinates snapshot creation, restoration, and cleanup", async () => {
  const root = "/virtual/snapshot-integration";
  const target = path.join(root, "catalog.json");
  await fs.mkdir(root, { recursive: true });
  await fs.writeFile(target, "old");
  const snapshot = await createActivationSnapshot([target]);
  await fs.writeFile(target, "new");
  expect(await snapshot.restore({ restorePointer: jest.fn() })).toEqual([]);
  await expect(fs.readFile(target, "utf8")).resolves.toBe("old");
  await expect(snapshot.cleanup()).resolves.toEqual([
    expect.objectContaining({ status: "fulfilled" }),
  ]);
});
