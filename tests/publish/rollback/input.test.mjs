import path from "node:path";
import { expect, test } from "@jest/globals";
import resolveRollbackInput from "../../../src/publish/rollback/input.mjs";

test("resolves rollback options and repository root", () => {
  const keyFingerprint = "A".repeat(40);
  const generation = "node-v26.1.2-el10-x86_64-20261120112233";
  expect(
    resolveRollbackInput(["--generation", generation], {
      NODEJS_REPOSITORY_ROOT: "/virtual/repository",
      NODEJS_SIGNING_KEY: keyFingerprint,
    }),
  ).toEqual({
    generation,
    keyFingerprint,
    gpgHome: path.resolve("/var/lib/eliware/nodejs-signing/gnupg"),
    root: path.resolve("/virtual/repository"),
  });
  expect(
    resolveRollbackInput(["--generation", generation], { NODEJS_SIGNING_KEY: keyFingerprint }),
  ).toMatchObject({ root: path.resolve("/var/eliware/nodejs-repository") });
});

test("requires a trusted signing fingerprint", () => {
  expect(() =>
    resolveRollbackInput(["--generation", "node-v26.1.2-el10-x86_64-20261120112233"], {}),
  ).toThrow("trusted release signing fingerprint");
});
