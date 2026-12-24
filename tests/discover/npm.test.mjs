import { expect, jest, test } from "@jest/globals";
import discoverLatestNpm from "../../src/discover/npm.mjs";

test("fetches and validates npm registry metadata", async () => {
  const metadata = {
    version: "12.2.3",
    dist: {
      tarball: "https://registry.npmjs.org/npm/-/npm-12.2.3.tgz",
      integrity: "sha512-abc123==",
    },
  };
  const fetchImpl = jest.fn(async (url, options) => {
    expect(url).toBe("https://registry.npmjs.org/npm/latest");
    expect(options.signal).toBeDefined();
    return { ok: true, json: async () => metadata };
  });
  await expect(discoverLatestNpm("latest", fetchImpl)).resolves.toEqual({
    version: "12.2.3",
    file: "npm-12.2.3.tgz",
    url: metadata.dist.tarball,
    integrity: metadata.dist.integrity,
  });
});

test("reports failed npm registry requests", async () => {
  await expect(
    discoverLatestNpm("latest", async () => ({ ok: false, status: 503 })),
  ).rejects.toThrow("npm registry returned HTTP 503");
});

test("uses the global fetch implementation", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      version: "12.2.3",
      dist: { tarball: "https://registry.npmjs.org/npm.tgz", integrity: "sha512-abc==" },
    }),
  });
  try {
    await expect(discoverLatestNpm()).resolves.toMatchObject({ version: "12.2.3" });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
