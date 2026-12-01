import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: renderReleaseCard } = await import("../../../src/report/card/render.mjs");

test("writes the card markup and returns the rendered image hash", async () => {
  await fs.mkdir("/virtual", { recursive: true });
  const renderImage = jest.fn(async () => "image-hash");
  const result = await renderReleaseCard({
    html: "<main>Release</main>",
    htmlPath: "/virtual/release-card.html",
    imagePath: "/virtual/release-card.png",
    renderImage,
  });
  expect(await fs.readFile("/virtual/release-card.html", "utf8")).toBe("<main>Release</main>");
  expect(renderImage).toHaveBeenCalledWith(
    "/virtual/release-card.html",
    "/virtual/release-card.png",
  );
  expect(result).toEqual({
    htmlPath: "/virtual/release-card.html",
    imagePath: "/virtual/release-card.png",
    imageSha256: "image-hash",
  });
});
