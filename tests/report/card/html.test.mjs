import { expect, jest, test } from "@jest/globals";
const loadReportCardLogo = jest.fn(async () => "data:image/svg+xml;base64,logo");
const renderReleaseCardHtml = jest.fn((input) => JSON.stringify(input));
jest.unstable_mockModule("../../../src/report/card/logo.mjs", () => ({
  default: loadReportCardLogo,
}));
jest.unstable_mockModule("../../../src/report/html.mjs", () => ({
  default: renderReleaseCardHtml,
}));
const { default: createReportCardHtml } = await import("../../../src/report/card/html.mjs");

test("loads the logo and renders release card HTML", async () => {
  const details = { runId: "run-1", status: "complete" };
  await expect(createReportCardHtml("/repository", details)).resolves.toContain(
    "data:image/svg+xml;base64,logo",
  );
  expect(loadReportCardLogo).toHaveBeenCalledWith("/repository");
  expect(renderReleaseCardHtml).toHaveBeenCalledWith({
    ...details,
    logoData: "data:image/svg+xml;base64,logo",
  });
});
