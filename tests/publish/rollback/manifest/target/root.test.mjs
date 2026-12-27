import { expect, jest, test } from "@jest/globals";
import validateGenerationRoot from "../../../../../src/publish/rollback/manifest/target/root.mjs";

test("accepts a directory that does not use a symbolic link", async () => {
  const getLstat = jest.fn(async () => ({
    isDirectory: () => true,
    isSymbolicLink: () => false,
  }));
  await expect(validateGenerationRoot("/virtual/generation", getLstat)).resolves.toBeUndefined();
});

test.each([
  { isDirectory: () => false, isSymbolicLink: () => false },
  { isDirectory: () => true, isSymbolicLink: () => true },
])("rejects an unsafe generation root", async (info) => {
  await expect(validateGenerationRoot("/virtual/generation", async () => info)).rejects.toThrow(
    "generation root is not a safe directory",
  );
});
