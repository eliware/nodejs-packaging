import { expect, test } from "@jest/globals";
import createCaptureCallbacks from "../../../../../src/conductor/commands/logged/capture/callbacks.mjs";

test("creates default callbacks for an uncaptured command", async () => {
  const callbacks = createCaptureCallbacks();
  expect(callbacks.onError(new Error("spawn"))).toBeUndefined();
  await expect(callbacks.onExit({ code: 0, stdout: "", stderr: "" })).resolves.toBe("");
});
