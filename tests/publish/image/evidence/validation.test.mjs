import { expect, jest, test } from "@jest/globals";
import writeImageValidation from "../../../../src/publish/image/evidence/validation.mjs";

test("writes image validation evidence", async () => {
  const writeJson = jest.fn();
  await writeImageValidation({
    stage: "/stage",
    image: {
      source_release: "26.13.1",
      repository: "ghcr.io/eliware/node26",
      tag: "26.13.1",
      digest: "sha256:image",
      base_image: "centos:stream10",
      base_image_digest: "sha256:base",
    },
    generated: "2026-11-19T12:00:00.000Z",
    files: { writeJson },
  });
  expect(writeJson).toHaveBeenCalledWith(
    expect.stringMatching(/metadata[\\/]validation[\\/]image\.json$/),
    expect.objectContaining({ node_version: "26.13.1", smoke_test: "passed", status: "passed" }),
  );
});
