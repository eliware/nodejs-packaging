import { createHash } from "node:crypto";
import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
jest.unstable_mockModule("node:fs", () => ({ createReadStream: fs.createReadStream }));
const { default: validateGeneration } =
  await import("../../../src/publish/rollback/validate-generation.mjs");

const generation = "node-v26.1.2-el10-x86_64-20261120112233";
const repositoryRoot = path.resolve("/virtual/rollback");
const root = path.join(repositoryRoot, ".generations", generation);
const manifestPath = path.join(root, "metadata/release-manifest.json");
const catalogPath = path.join(root, "metadata/catalog.json");
const repositoryPath = path.join(root, "el10/x86_64/stable/repodata/repomd.xml");
const filePath = path.join(root, "el10/x86_64/stable/node.rpm");
const hash = "a".repeat(64);

function fixtures(overrides = {}) {
  const active = {
    metadata_version: "0.1.0",
    schema: 1,
    generation,
    generated: "2026-11-20T11:22:33.000Z",
  };
  const manifest = {
    metadata_version: "0.1.0",
    schema: 1,
    generation_id: generation,
    signed: true,
    publication_ready: true,
    catalog_sha256: hash,
    repository_metadata_sha256: hash,
    files: [{ path: "el10/x86_64/stable/node.rpm", sha256: hash, size: 4 }],
    ...overrides,
  };
  const load = jest.fn(async (file) =>
    file.endsWith("active-generation.json") ? JSON.stringify(active) : JSON.stringify(manifest),
  );
  const hashFile = jest.fn(async () => hash);
  const lstat = jest.fn(async () => ({
    size: 4,
    isFile: () => true,
    isDirectory: () => true,
    isSymbolicLink: () => false,
  }));
  const listFiles = jest.fn(async () => manifest.files);
  return { load, hashFile, lstat, listFiles };
}

test("rejects a manifest that omits a generation file", async () => {
  const dependencies = fixtures();
  dependencies.listFiles.mockResolvedValue([
    { path: "el10/x86_64/stable/node.rpm", sha256: hash, size: 4 },
    { path: "metadata/active-generation.json", sha256: hash, size: 4 },
  ]);
  await expect(
    validateGeneration(repositoryRoot, generation, dependencies.load, dependencies),
  ).rejects.toThrow("generation manifest does not list every generation file");
});

test("matches complete manifests regardless of file ordering", async () => {
  const nodeFile = { path: "el10/x86_64/stable/node.rpm", sha256: hash, size: 4 };
  const activeFile = { path: "metadata/active-generation.json", sha256: hash, size: 4 };
  const dependencies = fixtures({ files: [nodeFile, activeFile] });
  dependencies.listFiles.mockResolvedValue([activeFile, nodeFile]);
  await expect(
    validateGeneration(repositoryRoot, generation, dependencies.load, dependencies),
  ).resolves.toMatchObject({ root });
});

test("validates and resolves a complete retained generation", async () => {
  const dependencies = fixtures();
  await expect(
    validateGeneration(repositoryRoot, generation, dependencies.load, dependencies),
  ).resolves.toEqual({
    root,
    manifest: manifestPath,
    signature: `${manifestPath}.asc`,
  });
  expect(dependencies.hashFile).toHaveBeenCalledWith(catalogPath);
  expect(dependencies.hashFile).toHaveBeenCalledWith(repositoryPath);
  expect(dependencies.hashFile).toHaveBeenCalledWith(filePath);
});

test("rejects mismatched generation metadata", async () => {
  const dependencies = fixtures();
  dependencies.load.mockImplementation(async (file) =>
    file.endsWith("active-generation.json")
      ? JSON.stringify({ metadata_version: "0.1.0", schema: 1, generation: "another" })
      : JSON.stringify({}),
  );
  await expect(
    validateGeneration(repositoryRoot, generation, dependencies.load, dependencies),
  ).rejects.toThrow("generation metadata does not match its directory");
});

test("rejects incomplete manifests, unsafe paths, and changed generation files", async () => {
  const incomplete = fixtures({ publication_ready: false });
  await expect(
    validateGeneration(repositoryRoot, generation, incomplete.load, incomplete),
  ).rejects.toThrow("generation manifest is not publication ready");

  const badMetadata = fixtures({ catalog_sha256: "b".repeat(64) });
  await expect(
    validateGeneration(repositoryRoot, generation, badMetadata.load, badMetadata),
  ).rejects.toThrow("generation file integrity check failed: metadata/catalog.json");
});

test("uses filesystem defaults to verify a retained generation", async () => {
  const directory = "/virtual/rollback-defaults";
  const generationRoot = path.join(directory, ".generations", generation);
  const metadataRoot = path.join(generationRoot, "metadata");
  const rpmPath = path.join(generationRoot, "el10/x86_64/stable/node.rpm");
  const repositoryPath = path.join(generationRoot, "el10/x86_64/stable/repodata/repomd.xml");
  const catalogPath = path.join(metadataRoot, "catalog.json");
  const digest = (content) => createHash("sha256").update(content).digest("hex");
  const rpm = "rpm bytes";
  const repository = "repository metadata";
  const catalog = "catalog metadata";
  const active = JSON.stringify({ metadata_version: "0.1.0", schema: 1, generation });
  await fs.mkdir(path.dirname(rpmPath), { recursive: true });
  await fs.mkdir(path.dirname(repositoryPath), { recursive: true });
  await fs.mkdir(metadataRoot, { recursive: true });
  await fs.writeFile(rpmPath, rpm);
  await fs.writeFile(repositoryPath, repository);
  await fs.writeFile(catalogPath, catalog);
  await fs.writeFile(path.join(metadataRoot, "active-generation.json"), active);
  await fs.writeFile(path.join(generationRoot, "generation.json"), active);
  await fs.writeFile(
    path.join(metadataRoot, "release-manifest.json"),
    JSON.stringify({
      metadata_version: "0.1.0",
      schema: 1,
      generation_id: generation,
      signed: true,
      publication_ready: true,
      catalog_sha256: digest(catalog),
      repository_metadata_sha256: digest(repository),
      files: [
        {
          path: "el10/x86_64/stable/node.rpm",
          sha256: digest(rpm),
          size: Buffer.byteLength(rpm),
        },
        {
          path: "el10/x86_64/stable/repodata/repomd.xml",
          sha256: digest(repository),
          size: Buffer.byteLength(repository),
        },
        {
          path: "generation.json",
          sha256: digest(active),
          size: Buffer.byteLength(active),
        },
        {
          path: "metadata/active-generation.json",
          sha256: digest(active),
          size: Buffer.byteLength(active),
        },
        {
          path: "metadata/catalog.json",
          sha256: digest(catalog),
          size: Buffer.byteLength(catalog),
        },
      ],
    }),
  );
  await expect(validateGeneration(directory, generation)).resolves.toMatchObject({
    root: generationRoot,
  });
});
