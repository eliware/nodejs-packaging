import { expect, jest, test } from "@jest/globals";
const activateGeneration = jest.fn();
const validateGeneration = jest.fn(async (root, generation) => {
  const generationRoot = `${root}/.generations/${generation}`;
  const manifest = `${generationRoot}/metadata/release-manifest.json`;
  return { root: generationRoot, manifest, signature: `${manifest}.asc` };
});
const fingerprint = "A".repeat(40);
const signatureStatus = `[GNUPG:] VALIDSIG ${fingerprint} 2026-01-01 1 0 4 0 1 10 00 ${fingerprint}\n`;
jest.unstable_mockModule("node:child_process", () => ({
  spawnSync: jest.fn(() => ({ status: 0, stdout: signatureStatus })),
}));
jest.unstable_mockModule("../../../src/publish/rollback/validate-generation.mjs", () => ({
  default: validateGeneration,
}));
jest.unstable_mockModule("../../../src/publish/activate-generation.mjs", () => ({
  default: activateGeneration,
}));
const { default: rollbackGeneration } = await import("../../../src/publish/rollback/run.mjs");

test("verifies and restores the requested retained stable generation", async () => {
  const root = "/virtual/rollback";
  const generation = "node-v26.1.2-el10-x86_64-20261120112233";
  await expect(rollbackGeneration(root, generation)).rejects.toThrow(
    "trusted release signing fingerprint is required",
  );
  expect(validateGeneration).toHaveBeenCalledWith(root, generation, undefined, {
    hashFile: undefined,
    lstat: undefined,
  });
  await expect(
    rollbackGeneration(root, generation, {
      keyFingerprint: fingerprint,
      gpgHome: "/keys",
    }),
  ).resolves.toBe(generation);
  expect(activateGeneration).toHaveBeenCalledWith(
    expect.objectContaining({
      repositoryRoot: root,
      generationRoot: `${root}/.generations/${generation}`,
      rootFiles: [
        {
          source: "keys/RPM-GPG-KEY-ELIWARE-NODEJS",
          destination: "keys/RPM-GPG-KEY-ELIWARE-NODEJS",
        },
        { source: "nodejs26.repo", destination: "nodejs26.repo" },
      ],
    }),
  );
  const verify = jest.fn(() => ({ status: 0, stdout: signatureStatus }));
  await expect(
    rollbackGeneration(root, generation, {
      verify,
      keyFingerprint: fingerprint,
      gpgHome: "/keys",
      activate: jest.fn(),
    }),
  ).resolves.toBe(generation);
  expect(verify).toHaveBeenCalled();
});

test("does not activate a generation after signature verification fails", async () => {
  const root = "/virtual/rollback-bad";
  const generation = "node-v26.1.2-el10-x86_64-20261120112233";
  const activate = jest.fn();
  await expect(
    rollbackGeneration(root, generation, {
      verify: () => ({ status: 1, stderr: "invalid" }),
      keyFingerprint: fingerprint,
      gpgHome: "/keys",
      activate,
    }),
  ).rejects.toThrow("signature verification failed");
  expect(activate).not.toHaveBeenCalled();
});
