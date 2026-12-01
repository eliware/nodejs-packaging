import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: withCandidateStaging } =
  await import("../../../src/generate/candidate/staging.mjs");

test("moves a prepared generation into place and removes staging", async () => {
  const output = "/virtual/output/generation-1";
  const result = await withCandidateStaging(output, async (candidate) => {
    await fs.mkdir(candidate, { recursive: true });
    await fs.writeFile(path.join(candidate, "ready.txt"), "ready");
    return { complete: true };
  });
  expect(result).toEqual({ complete: true });
  await expect(fs.readFile(path.join(output, "ready.txt"), "utf8")).resolves.toBe("ready");
  await expect(fs.readdir(path.dirname(output))).resolves.toEqual(["generation-1"]);
});

test("removes staging when preparation fails", async () => {
  const output = "/virtual/failed/generation-1";
  await expect(
    withCandidateStaging(output, async (candidate) => {
      await fs.mkdir(candidate, { recursive: true });
      throw new Error("prepare failed");
    }),
  ).rejects.toThrow("prepare failed");
  await expect(fs.readdir(path.dirname(output))).resolves.toEqual([]);
});
