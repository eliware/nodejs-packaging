import { expect, test } from "@jest/globals";
import createBuildkitTools from "../../../src/image/buildkit/tools.mjs";
import createBuildkitRegistry from "../../../src/image/buildkit/registry.mjs";

test("rejects invalid registry digests and incomplete TLS settings", () => {
  const tools = createBuildkitTools();
  expect(() => createBuildkitRegistry(() => "invalid").registryDigest("example")).toThrow();
  expect(() => tools.buildkitConnection({})).toThrow();
  expect(() => createBuildkitRegistry(() => "").promoteImage("example", "invalid")).toThrow();
});
