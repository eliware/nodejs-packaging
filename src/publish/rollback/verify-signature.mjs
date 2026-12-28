import { spawnSync } from "node:child_process";
import validateGenerationSignatureStatus from "./signature/status.mjs";

export default function verifyGenerationSignature(
  signature,
  manifest,
  { gpgHome, keyFingerprint, run = spawnSync },
) {
  if (!/^[A-F0-9]{40}$/.test(keyFingerprint || ""))
    throw new Error("trusted release signing fingerprint is required for rollback");
  const result = run(
    "gpg",
    ["--batch", "--homedir", gpgHome, "--status-fd=1", "--verify", signature, manifest],
    { encoding: "utf8" },
  );
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(
      `generation signature verification failed: ${result.stderr || "unknown error"}`,
    );
  validateGenerationSignatureStatus(result.stdout, keyFingerprint);
}
