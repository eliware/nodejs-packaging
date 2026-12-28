import { expect, test } from "@jest/globals";
import resolveGenerationRoot from "../../../../src/publish/rollback/validation/input.mjs";

test("resolves a retained generation root", () => {
  expect(resolveGenerationRoot("/repo", "node-v26.1.2-el10-x86_64-20261120112233")).toBe(
    "/repo/.generations/node-v26.1.2-el10-x86_64-20261120112233",
  );
});

test("rejects invalid generation identifiers before resolving a root", () => {
  expect(() => resolveGenerationRoot("/repo", "invalid")).toThrow(
    "pass a retained stable generation identifier",
  );
});
