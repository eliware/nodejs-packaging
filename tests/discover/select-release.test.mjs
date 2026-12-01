import { expect, test } from "@jest/globals";
import selectNodeRelease from "../../src/discover/select-release.mjs";

test("selects the newest supported release and builds its source record", () => {
  expect(
    selectNodeRelease([
      { version: "v27.0.0", files: ["linux-x64"] },
      { version: "v26.13.0", files: ["linux-x64"], date: "2026-01-01" },
      { version: "v26.13.1", files: ["linux-x64"], date: "2026-01-02" },
    ]),
  ).toMatchObject({
    node_version: "26.13.1",
    released: "2026-01-02",
    source: { file: "node-v26.13.1-linux-x64.tar.xz" },
  });
});
