import { expect, test } from "@jest/globals";
import pathExists from "../../src/generate/existence.mjs";

test("reports existing and missing paths", async () => {
  await expect(pathExists("/virtual/file", async () => ({}))).resolves.toBe(true);
  await expect(
    pathExists("/virtual/missing", async () => {
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    }),
  ).resolves.toBe(false);
});

test("rethrows other filesystem errors", async () => {
  const denied = Object.assign(new Error("denied"), { code: "EACCES" });
  await expect(
    pathExists("/virtual/denied", async () => {
      throw denied;
    }),
  ).rejects.toBe(denied);
});
