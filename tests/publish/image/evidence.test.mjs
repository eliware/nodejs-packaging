import { expect, jest, test } from "@jest/globals";

const writePackageEvidence = jest.fn(async () => "/stage/metadata/provenance/package.json");
const writeImageValidation = jest.fn(async () => {});
const writeImageProvenance = jest.fn(async () => "/stage/metadata/provenance/image.json");
const sign = jest.fn(async () => {});
const rm = jest.fn(async () => {});
jest.unstable_mockModule("../../../src/publish/image/evidence/package.mjs", () => ({
  default: writePackageEvidence,
}));
jest.unstable_mockModule("../../../src/publish/image/evidence/validation.mjs", () => ({
  default: writeImageValidation,
}));
jest.unstable_mockModule("../../../src/publish/image/evidence/provenance.mjs", () => ({
  default: writeImageProvenance,
}));
jest.unstable_mockModule("../../../src/publish/sign.mjs", () => ({ default: sign }));
jest.unstable_mockModule("node:fs/promises", () => ({ rm }));
const { default: writeImageEvidence } = await import("../../../src/publish/image/evidence.mjs");

test("coordinates evidence writers and signs both provenance records", async () => {
  const input = {
    stage: "/stage",
    image: { source_release: "26.13.1" },
    imageRecord: { provenance_path: "metadata/provenance/image.json" },
    generationId: "generation-1",
    generated: "2026-11-19T12:00:00.000Z",
    keyFingerprint: "F".repeat(40),
    gpgHome: "/keys",
    files: { writeJson: jest.fn() },
  };
  await writeImageEvidence(input);
  expect(writePackageEvidence).toHaveBeenCalledWith({
    stage: input.stage,
    generationId: input.generationId,
    files: input.files,
  });
  expect(rm).toHaveBeenCalledWith("/stage/metadata/provenance/package.json.asc", { force: true });
  expect(writeImageValidation).toHaveBeenCalledWith({
    stage: input.stage,
    image: input.image,
    generated: input.generated,
    files: input.files,
  });
  expect(writeImageProvenance).toHaveBeenCalledWith(
    expect.objectContaining({ image: input.image, imageRecord: input.imageRecord }),
  );
  expect(sign).toHaveBeenNthCalledWith(
    1,
    "/stage/metadata/provenance/package.json",
    input.keyFingerprint,
    input.gpgHome,
  );
  expect(sign).toHaveBeenNthCalledWith(
    2,
    "/stage/metadata/provenance/image.json",
    input.keyFingerprint,
    input.gpgHome,
  );
});
