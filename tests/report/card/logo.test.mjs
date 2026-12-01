import { expect, jest, test } from "@jest/globals";
import path from "node:path";
const readFile = jest.fn(async () => Buffer.from("<svg />"));
jest.unstable_mockModule("node:fs/promises", () => ({ readFile }));
const { default: loadReportCardLogo } = await import("../../../src/report/card/logo.mjs");

test("loads and encodes the brand logo as an SVG data URL", async () => {
  await expect(loadReportCardLogo("/repository")).resolves.toBe(
    `data:image/svg+xml;base64,${Buffer.from("<svg />").toString("base64")}`,
  );
  expect(readFile).toHaveBeenCalledWith(path.join("/repository", "assets/eliware-brand.svg"));
});
