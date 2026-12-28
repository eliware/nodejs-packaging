import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export default async function updateLatestReportPointer(repositoryRoot, report, dependencies = {}) {
  const makeDirectory = dependencies.mkdir || mkdir;
  const save = dependencies.writeFile || writeFile;
  const metadataRoot = path.join(repositoryRoot, "metadata");
  await makeDirectory(metadataRoot, { recursive: true });
  await save(
    path.join(metadataRoot, "latest-release-report.json"),
    `${JSON.stringify(
      {
        metadata_version: "0.1.0",
        schema: 1,
        run_id: report.run_id,
        report: report.card.png.replace(/release-card\.png$/, "release-report.json"),
        card: report.card.latest,
      },
      null,
      2,
    )}\n`,
  );
}
