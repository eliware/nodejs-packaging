import { createHash } from "node:crypto";
import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import loadImageBuildInputs from "../../../src/image/build-support/inputs.mjs";

test("loads and verifies image build inputs", async () => {
  const rpmData = Buffer.from("rpm bytes");
  const publishedRelease = {
    package: { sha256: createHash("sha256").update(rpmData).digest("hex") },
    source: { sha256: "a".repeat(64) },
  };
  const loadRelease = jest.fn(async () => ({
    publishedRelease,
    generationId: "generation",
    rpmPath: "/repo/rpm",
  }));
  const readFile = jest.fn(async (file) => (file === "/repo/rpm" ? rpmData : Buffer.from("key")));
  await expect(
    loadImageBuildInputs("/repo", "26.13.1", { loadRelease, readFile }),
  ).resolves.toEqual({
    publishedRelease,
    generationId: "generation",
    rpmData,
    publicKeyData: Buffer.from("key"),
  });
  expect(readFile).toHaveBeenCalledWith(path.join("/repo", "keys/RPM-GPG-KEY-ELIWARE-NODEJS"));
});

test("rejects a mismatched RPM or missing source checksum", async () => {
  const base = { package: { sha256: "a".repeat(64) }, source: { sha256: "b".repeat(64) } };
  const loadRelease = async (_repo, _version) => ({
    publishedRelease: base,
    generationId: "g",
    rpmPath: "/rpm",
  });
  await expect(
    loadImageBuildInputs("/repo", "26.13.1", {
      loadRelease,
      readFile: async () => Buffer.from("rpm"),
    }),
  ).rejects.toThrow("RPM checksum");
  const matching = {
    ...base,
    package: { sha256: createHash("sha256").update("rpm").digest("hex") },
    source: {},
  };
  await expect(
    loadImageBuildInputs("/repo", "26.13.1", {
      loadRelease: async () => ({ publishedRelease: matching, generationId: "g", rpmPath: "/rpm" }),
      readFile: async () => Buffer.from("rpm"),
    }),
  ).rejects.toThrow("source checksum");
});
