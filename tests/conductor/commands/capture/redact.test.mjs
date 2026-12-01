import { expect, test } from "@jest/globals";
import redactCapturedResult from "../../../../src/conductor/commands/capture/redact-result.mjs";

test("redacts captured output and preserves process result fields", () => {
  const webhook = "https://discordapp.com/api/webhooks/123/secretvalue";
  const result = redactCapturedResult(
    { code: 0, stdout: webhook, stderr: "plain output" },
    { DISCORD_WEBHOOK: webhook },
  );
  expect(result).toEqual({ code: 0, stdout: "[REDACTED]", stderr: "plain output" });
});
