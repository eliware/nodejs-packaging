import { expect, test } from "@jest/globals";
import createBuildkitTools from "../../../src/image/buildkit/tools.mjs";

test("rejects invalid registry digests and incomplete TLS settings", () => {
  const tools = createBuildkitTools();
  expect(() => tools.registryDigest("example", () => "invalid")).toThrow();
  expect(() => tools.buildkitConnection({})).toThrow();
  expect(() => tools.promoteImage("example", "invalid")).toThrow();
});
