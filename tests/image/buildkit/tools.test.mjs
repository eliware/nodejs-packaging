import { expect, jest, test } from "@jest/globals";
import createBuildkitTools from "../../../src/image/buildkit/tools.mjs";
import createBuildkitRegistry from "../../../src/image/buildkit/registry.mjs";

test("rejects invalid registry digests and incomplete TLS settings", () => {
  const tools = createBuildkitTools();
  expect(() => createBuildkitRegistry(() => "invalid").registryDigest("example")).toThrow();
  expect(() => tools.buildkitConnection({})).toThrow();
  expect(() => createBuildkitRegistry(() => "").promoteImage("example", "invalid")).toThrow();
});

test("runs image tools and reports failures", () => {
  const tools = createBuildkitTools();
  const run = jest.fn().mockReturnValueOnce({ status: 0, stdout: " ok " });
  expect(tools.runImageTool("tool", [], run)).toBe("ok");
  const failure = new Error("missing");
  expect(() => tools.runImageTool("tool", [], () => ({ error: failure }))).toThrow(failure);
  expect(() => tools.runImageTool("tool", [], () => ({ status: 1 }))).toThrow(
    "tool exited with status 1",
  );
});
