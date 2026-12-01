import { expect, jest, test } from "@jest/globals";
import path from "node:path";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
const spawnSync = jest.fn(() => ({ status: 0, stderr: "" }));
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:fs", () => ({ createReadStream: fs.createReadStream }));
jest.unstable_mockModule("node:child_process", () => ({ spawnSync }));
const { default: prepareCandidateRpm } =
  await import("../../../src/generate/candidate/rpm-input.mjs");

test("copies candidate inputs and prepares the RPM record", async () => {
  await fs.mkdir("/virtual/repository/templates", { recursive: true });
  await fs.mkdir("/virtual/candidate", { recursive: true });
  await fs.writeFile("/virtual/repository/templates/nodejs26.repo", "[nodejs26]\n");
  await fs.writeFile("/virtual/build-node.rpm", "rpm payload");
  const result = await prepareCandidateRpm({
    root: "/virtual/repository",
    candidate: "/virtual/candidate",
    rpmPath: "/virtual/build-node.rpm",
    rpmRecord: { path: "node.rpm", sha256: "old", size: 1 },
  });
  expect(result.rpmDirectory).toBe(path.join("/virtual/candidate", "el10/x86_64/stable"));
  expect(result.rpmRecordUpdated).toMatchObject({
    path: "el10/x86_64/stable/node.rpm",
    sha256: expect.any(String),
    size: expect.any(Number),
  });
  await expect(fs.readFile(path.join("/virtual/candidate", "nodejs26.repo"), "utf8")).resolves.toBe(
    "[nodejs26]\n",
  );
  expect(spawnSync).toHaveBeenCalledWith(
    "createrepo_c",
    ["--checksum", "sha256", result.rpmDirectory],
    {
      encoding: "utf8",
    },
  );
});
