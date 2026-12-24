import { expect, test } from "@jest/globals";
import selectNodeRelease from "../../src/discover/select-release.mjs";

test("builds the signed source URLs for a selected release", () => {
  expect(
    selectNodeRelease([{ version: "v26.13.1", files: ["linux-x64"], date: "2026-01-02" }]),
  ).toEqual({
    metadata_version: "0.1.0",
    schema: 1,
    node_version: "26.13.1",
    released: "2026-01-02",
    source: {
      file: "node-v26.13.1-linux-x64.tar.xz",
      url: "https://nodejs.org/dist/v26.13.1/node-v26.13.1-linux-x64.tar.xz",
      checksums_file: "SHASUMS256.txt",
      checksums_url: "https://nodejs.org/dist/v26.13.1/SHASUMS256.txt",
      signature_file: "SHASUMS256.txt.sig",
      signature_url: "https://nodejs.org/dist/v26.13.1/SHASUMS256.txt.sig",
    },
  });
});
