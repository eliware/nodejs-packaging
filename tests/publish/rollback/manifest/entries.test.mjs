import { expect, jest, test } from "@jest/globals";
import validateManifestEntries from "../../../../src/publish/rollback/manifest/entries.mjs";

test("validates each manifest target and its integrity in order", async () => {
  const lstat = jest
    .fn()
    .mockResolvedValueOnce({ isDirectory: () => true, isSymbolicLink: () => false })
    .mockResolvedValueOnce({ isFile: () => true, size: 3 });
  const hash = jest.fn(async () => "a".repeat(64));
  await expect(
    validateManifestEntries(
      "/generation",
      [{ path: "one.rpm", sha256: "a".repeat(64), size: 3 }],
      lstat,
      hash,
    ),
  ).resolves.toBeUndefined();
  expect(lstat).toHaveBeenCalledTimes(2);
  expect(hash).toHaveBeenCalledTimes(1);
});
