import { expect, jest, test } from "@jest/globals";
import withTemporaryFile from "../../../../src/prepare/download/file/temporary.mjs";

test("creates and removes a temporary path after successful work", async () => {
  const action = jest.fn(async (file) => file);
  const remove = jest.fn();
  await expect(
    withTemporaryFile("/cache/archive", action, { randomUUID: () => "run-1", rm: remove }),
  ).resolves.toBe("/cache/archive.run-1.part");
  expect(action).toHaveBeenCalledWith("/cache/archive.run-1.part");
  expect(remove).toHaveBeenCalledWith("/cache/archive.run-1.part", { force: true });
});

test("removes the temporary path after work fails", async () => {
  const remove = jest.fn();
  await expect(
    withTemporaryFile(
      "/cache/archive",
      async () => {
        throw new Error("write failed");
      },
      { randomUUID: () => "run-2", rm: remove },
    ),
  ).rejects.toThrow("write failed");
  expect(remove).toHaveBeenCalledWith("/cache/archive.run-2.part", { force: true });
});

test("uses default temporary file operations", async () => {
  await expect(withTemporaryFile("/cache/archive", async (file) => file)).resolves.toMatch(
    /^\/cache\/archive\..+\.part$/,
  );
});
