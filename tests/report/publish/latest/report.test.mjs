import { expect, jest, test } from "@jest/globals";
import updateLatestReportPointer from "../../../../src/report/publish/latest/report.mjs";

test("writes the latest report pointer", async () => {
  const mkdir = jest.fn();
  const writeFile = jest.fn();
  await updateLatestReportPointer(
    "/repository",
    {
      run_id: "run-1",
      card: {
        png: "https://example.test/release-card.png",
        latest: "https://example.test/latest.png",
      },
    },
    { mkdir, writeFile },
  );
  expect(mkdir).toHaveBeenCalledWith("/repository/metadata", { recursive: true });
  expect(writeFile).toHaveBeenCalledWith(
    "/repository/metadata/latest-release-report.json",
    expect.stringContaining('"run_id": "run-1"'),
  );
});
