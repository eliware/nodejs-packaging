import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: persistRunReport } = await import("../../../src/report/publish/run.mjs");

test("creates the run directory and writes its report record", async () => {
  const repositoryRoot = "/virtual/report-publish";
  const report = { run_id: "run-1", status: "certified" };
  const reportPath = await persistRunReport({ repositoryRoot, runId: "run-1", report });
  expect(reportPath).toBe(path.join(repositoryRoot, "metadata/runs/run-1/release-report.json"));
  await expect(fs.readFile(reportPath, "utf8")).resolves.toBe(
    `${JSON.stringify(report, null, 2)}\n`,
  );
});
