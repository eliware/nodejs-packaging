import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:fs", () => ({ createReadStream: fs.createReadStream }));
const { default: finalizeCandidate } = await import("../../../src/generate/candidate/finalize.mjs");

test("writes candidate checksums, manifest, and repository index", async () => {
  const candidate = "/virtual/candidate";
  const rpmDirectory = path.join(candidate, "el10/x86_64/stable");
  await fs.mkdir(path.join(candidate, "metadata"), { recursive: true });
  await fs.mkdir(path.join(rpmDirectory, "repodata"), { recursive: true });
  await fs.writeFile(path.join(candidate, "metadata/catalog.json"), "catalog");
  await fs.writeFile(path.join(rpmDirectory, "repodata/repomd.xml"), "metadata");
  await fs.writeFile(path.join(rpmDirectory, "node.rpm"), "rpm");
  await finalizeCandidate({
    candidate,
    rpmDirectory,
    rpmSha256: "a".repeat(64),
    rpmRecord: { path: "node.rpm" },
    generationId: "generation-1",
    generated: new Date("2026-12-01T12:00:00.000Z"),
  });
  const manifest = JSON.parse(
    await fs.readFile(path.join(candidate, "metadata/release-manifest.json"), "utf8"),
  );
  expect(manifest).toEqual(
    expect.objectContaining({
      generation_id: "generation-1",
      signed: false,
      publication_ready: false,
      files: expect.arrayContaining([
        expect.objectContaining({ path: "el10/x86_64/stable/node.rpm" }),
      ]),
    }),
  );
  await expect(fs.readFile(path.join(rpmDirectory, "SHA256SUMS"), "utf8")).resolves.toContain(
    "node.rpm",
  );
  await expect(
    fs.stat(path.join(candidate, "metadata/repository-index.json")),
  ).resolves.toBeDefined();
});
