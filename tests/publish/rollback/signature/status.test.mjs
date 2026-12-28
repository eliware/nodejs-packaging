import { expect, test } from "@jest/globals";
import validateGenerationSignatureStatus from "../../../../src/publish/rollback/signature/status.mjs";

test("accepts the trusted primary fingerprint", () => {
  expect(() =>
    validateGenerationSignatureStatus(
      `[GNUPG:] VALIDSIG ${"A".repeat(40)} 2026 0 4 0 1 10 00 ${"A".repeat(40)}`,
      "A".repeat(40),
    ),
  ).not.toThrow();
});

test("rejects an untrusted signature status", () => {
  expect(() => validateGenerationSignatureStatus("", "A".repeat(40))).toThrow(
    "generation signature was not made by the trusted release signing key",
  );
});
