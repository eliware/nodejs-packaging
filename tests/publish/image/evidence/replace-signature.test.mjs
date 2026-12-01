import { expect, jest, test } from "@jest/globals";

const rm = jest.fn(async () => {});
const sign = jest.fn(async () => {});
jest.unstable_mockModule("node:fs/promises", () => ({ rm }));
jest.unstable_mockModule("../../../../src/publish/sign.mjs", () => ({ default: sign }));
const { default: replaceEvidenceSignature } =
  await import("../../../../src/publish/image/evidence/replace-signature.mjs");

test("removes an old signature before signing the replacement", async () => {
  await replaceEvidenceSignature("/stage/package.json", "A".repeat(40), "/keys");
  expect(rm).toHaveBeenCalledWith("/stage/package.json.asc", { force: true });
  expect(sign).toHaveBeenCalledWith("/stage/package.json", "A".repeat(40), "/keys");
});
