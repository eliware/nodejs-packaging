import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import publishRecordedLatest from "../../../src/image/publish/recorded-latest.mjs";

test("publishes the latest tag from a recorded image digest", async () => {
  const load = jest.fn(async () => JSON.stringify({ published: true, digest: "sha256:image" }));
  const publishLatest = jest.fn(async () => "sha256:image");
  await expect(
    publishRecordedLatest({
      root: "/virtual/project",
      version: "26.13.1",
      repository: "ghcr.io/eliware/node26",
      load,
      publishLatest,
    }),
  ).resolves.toBe("sha256:image");
  expect(load).toHaveBeenCalledWith(
    path.join("/virtual/project", "artifacts/images", "26.13.1", "image.json"),
    "utf8",
  );
  expect(publishLatest).toHaveBeenCalledWith(
    "ghcr.io/eliware/node26:26.13.1",
    "ghcr.io/eliware/node26",
    "sha256:image",
  );
});

test("rejects a record without a successful publication", async () => {
  await expect(
    publishRecordedLatest({
      root: "/virtual/project",
      version: "26.13.1",
      repository: "ghcr.io/eliware/node26",
      load: async () => JSON.stringify({ published: false }),
      publishLatest: jest.fn(),
    }),
  ).rejects.toThrow("image record does not contain a successful publication");
});
