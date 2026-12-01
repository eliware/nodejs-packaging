import { expect, jest, test } from "@jest/globals";

const fingerprint = "A".repeat(40);
const verifyNodeSignature = jest.fn(async () => fingerprint);
jest.unstable_mockModule("../../../src/prepare/verification/signature.mjs", () => ({
  default: verifyNodeSignature,
}));
const { default: verifyTrustedKey } =
  await import("../../../src/prepare/verification/trusted-key.mjs");

const input = {
  keyConfig: { fingerprints: [fingerprint] },
  keyringDir: "/keys",
  signaturePath: "/checksums.sig",
  checksumsPath: "/checksums.txt",
};

test("accepts a signature from an approved key", async () => {
  await expect(verifyTrustedKey(input)).resolves.toBe(fingerprint);
});

test("rejects a signature from an unapproved key", async () => {
  await expect(verifyTrustedKey({ ...input, keyConfig: { fingerprints: [] } })).rejects.toThrow(
    `Node.js checksum signature uses an unapproved key: ${fingerprint}`,
  );
});
