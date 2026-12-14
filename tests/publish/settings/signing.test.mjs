import path from "node:path";
import { expect, test } from "@jest/globals";
import resolveSigningSettings from "../../../src/publish/settings/signing.mjs";

test("resolves shared repository and signing defaults", () => {
  expect(resolveSigningSettings({ NODEJS_SIGNING_KEY: "A".repeat(40) })).toEqual({
    repositoryRoot: path.resolve("/var/eliware/nodejs-repository"),
    keyFingerprint: "A".repeat(40),
    gpgHome: path.resolve("/var/lib/eliware/nodejs-signing/gnupg"),
  });
});

test("uses explicit repository and GnuPG paths", () => {
  expect(
    resolveSigningSettings(
      {
        NODEJS_REPOSITORY_ROOT: "/env/repository",
        NODEJS_SIGNING_KEY: "B".repeat(40),
        NODEJS_GNUPGHOME: "/keys",
      },
      "/argument/repository",
    ),
  ).toEqual({
    repositoryRoot: path.resolve("/argument/repository"),
    keyFingerprint: "B".repeat(40),
    gpgHome: path.resolve("/keys"),
  });
});
