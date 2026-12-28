import { expect, jest, test } from "@jest/globals";
import path from "node:path";

const rollbackGeneration = jest.fn(async (root, generation) => generation);
jest.unstable_mockModule("../../../src/publish/rollback/run.mjs", () => ({
  default: rollbackGeneration,
}));
const { default: rollbackRepository } =
  await import("../../../src/publish/rollback/entrypoint.mjs");
const { default: runRollback } = await import("../../../src/publish/rollback/cli.mjs");

test("uses process arguments and environment by default", async () => {
  const argv = process.argv;
  const oldRoot = process.env.NODEJS_REPOSITORY_ROOT;
  const oldKey = process.env.NODEJS_SIGNING_KEY;
  const generation = "node-v26.13.1-el10-x86_64-20261119161944";
  process.argv = [process.execPath, "rollback-repository.mjs", "--generation", generation];
  process.env.NODEJS_REPOSITORY_ROOT = "/repo";
  process.env.NODEJS_SIGNING_KEY = "A".repeat(40);
  try {
    await runRollback();
    expect(rollbackGeneration).toHaveBeenCalledWith(
      "/repo",
      generation,
      expect.objectContaining({ keyFingerprint: "A".repeat(40) }),
    );
  } finally {
    process.argv = argv;
    if (oldRoot === undefined) delete process.env.NODEJS_REPOSITORY_ROOT;
    else process.env.NODEJS_REPOSITORY_ROOT = oldRoot;
    if (oldKey === undefined) delete process.env.NODEJS_SIGNING_KEY;
    else process.env.NODEJS_SIGNING_KEY = oldKey;
  }
});

test.each([
  { label: "configured", repositoryRoot: path.resolve("/repo"), useDefaultInputs: false },
  { label: "default", repositoryRoot: path.resolve("/default-repo"), useDefaultInputs: true },
])("reports successful restore for $label inputs", async ({ repositoryRoot, useDefaultInputs }) => {
  const output = { log: jest.fn(), error: jest.fn() };
  const keyFingerprint = "A".repeat(40);
  const generation = "node-v26.13.1-el10-x86_64-20261119161944";
  const gpgHome = path.resolve("/var/lib/eliware/nodejs-signing/gnupg");
  let defaultLog;
  if (!useDefaultInputs) {
    await rollbackRepository(
      ["--generation", generation],
      { NODEJS_REPOSITORY_ROOT: repositoryRoot, NODEJS_SIGNING_KEY: keyFingerprint },
      output,
    );
  } else {
    const argv = process.argv;
    const previousRoot = process.env.NODEJS_REPOSITORY_ROOT;
    const previousKey = process.env.NODEJS_SIGNING_KEY;
    defaultLog = jest.spyOn(console, "log").mockImplementation(() => {});
    process.argv = [process.execPath, "rollback-repository.mjs", "--generation", generation];
    process.env.NODEJS_REPOSITORY_ROOT = repositoryRoot;
    process.env.NODEJS_SIGNING_KEY = keyFingerprint;
    try {
      await rollbackRepository();
      expect(defaultLog).toHaveBeenCalledWith(`Restored ${generation}`);
    } finally {
      process.argv = argv;
      if (previousRoot === undefined) delete process.env.NODEJS_REPOSITORY_ROOT;
      else process.env.NODEJS_REPOSITORY_ROOT = previousRoot;
      if (previousKey === undefined) delete process.env.NODEJS_SIGNING_KEY;
      else process.env.NODEJS_SIGNING_KEY = previousKey;
      defaultLog.mockRestore();
    }
  }
  expect(rollbackGeneration).toHaveBeenLastCalledWith(repositoryRoot, generation, {
    keyFingerprint,
    gpgHome,
  });
  if (!useDefaultInputs) expect(output.log).toHaveBeenCalledWith(`Restored ${generation}`);
});

test("reports rollback failures through the CLI output", async () => {
  const oldStatus = process.exitCode;
  const output = { log: jest.fn(), error: jest.fn() };
  rollbackGeneration.mockRejectedValueOnce(new Error("rollback failed"));
  const keyFingerprint = "A".repeat(40);
  try {
    process.exitCode = 0;
    await expect(
      rollbackRepository(
        ["--generation", "node-v26.13.1-el10-x86_64-20261119161944"],
        { NODEJS_SIGNING_KEY: keyFingerprint },
        output,
      ),
    ).rejects.toThrow("rollback failed");
    expect(output.error).toHaveBeenCalledWith("rollback failed");
    expect(process.exitCode).toBe(1);
  } finally {
    process.exitCode = oldStatus;
  }
});

test.each([
  { argv: ["--generation", "bad"], env: { NODEJS_SIGNING_KEY: "A".repeat(40) } },
  { argv: ["--generation", "node-v26.13.1-el10-x86_64-20261119161944"], env: {} },
])("reports invalid rollback input through the CLI", async ({ argv, env }) => {
  const oldStatus = process.exitCode;
  const output = { log: jest.fn(), error: jest.fn() };
  rollbackGeneration.mockClear();
  try {
    process.exitCode = 0;
    await expect(rollbackRepository(argv, env, output)).rejects.toThrow();
    expect(output.error).toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
    expect(rollbackGeneration).not.toHaveBeenCalled();
  } finally {
    process.exitCode = oldStatus;
  }
});
