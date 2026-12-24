import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export default async function persistRunReport({ repositoryRoot, runId, report }) {
  const reportPath = path.join(repositoryRoot, "metadata/runs", runId, "release-report.json");
  await mkdir(path.dirname(reportPath), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
  return reportPath;
}
