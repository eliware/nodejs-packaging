import { expect, jest, test } from "@jest/globals";
const download = jest.fn(async () => {});
jest.unstable_mockModule("../../src/prepare/download.mjs", () => ({ default: download }));
const { default: downloadReleaseInputs } = await import("../../src/prepare/download-inputs.mjs");

test("downloads release archives and the verification keyring from trusted hosts", async () => {
  const downloadFile = jest.fn(async () => {});
  await downloadReleaseInputs({
    release: {
      source: {
        url: "https://nodejs.org/node.tar.xz",
        checksums_url: "https://nodejs.org/SHA256SUMS",
        signature_url: "https://nodejs.org/SHA256SUMS.sig",
      },
    },
    npmRelease: { url: "https://registry.npmjs.org/npm.tgz" },
    archivePath: "/cache/node.tar.xz",
    checksumsPath: "/cache/SHA256SUMS",
    signaturePath: "/cache/SHA256SUMS.sig",
    npmArchivePath: "/cache/npm.tgz",
    keyringPath: "/cache/pubring.kbx",
    downloadFile,
  });
  expect(downloadFile).toHaveBeenCalledTimes(5);
  expect(downloadFile).toHaveBeenNthCalledWith(
    1,
    "https://nodejs.org/node.tar.xz",
    "/cache/node.tar.xz",
    ["nodejs.org", "raw.githubusercontent.com"],
  );
  expect(downloadFile).toHaveBeenNthCalledWith(
    4,
    "https://registry.npmjs.org/npm.tgz",
    "/cache/npm.tgz",
    ["registry.npmjs.org"],
  );
  expect(downloadFile).toHaveBeenNthCalledWith(
    5,
    "https://raw.githubusercontent.com/nodejs/release-keys/main/gpg-only-active-keys/pubring.kbx",
    "/cache/pubring.kbx",
    ["nodejs.org", "raw.githubusercontent.com"],
  );
  expect(downloadFile.mock.calls[1][2]).toBe(downloadFile.mock.calls[0][2]);
  expect(downloadFile.mock.calls[2][2]).toBe(downloadFile.mock.calls[0][2]);
  expect(downloadFile.mock.calls[4][2]).toBe(downloadFile.mock.calls[0][2]);
});

test("uses the package downloader when no downloader is supplied", async () => {
  download.mockClear();
  await downloadReleaseInputs({
    release: {
      source: {
        url: "https://nodejs.org/node.tar.xz",
        checksums_url: "https://nodejs.org/SHA256SUMS",
        signature_url: "https://nodejs.org/SHA256SUMS.sig",
      },
    },
    npmRelease: { url: "https://registry.npmjs.org/npm.tgz" },
    archivePath: "/cache/node.tar.xz",
    checksumsPath: "/cache/SHA256SUMS",
    signaturePath: "/cache/SHA256SUMS.sig",
    npmArchivePath: "/cache/npm.tgz",
    keyringPath: "/cache/pubring.kbx",
  });
  expect(download).toHaveBeenCalledTimes(5);
});
