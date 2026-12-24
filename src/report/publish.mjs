import updateLatestReport from "./publish/latest.mjs";
import persistRunReport from "./publish/run.mjs";
import reportRecordModule from "./record.mjs";

const { createReportRecord } = reportRecordModule();

export default async function publishReport({
  runId,
  repositoryRoot,
  imagePath,
  nodeVersion,
  npmVersion,
  baseDigest,
  imageDigest,
  imageId,
  rpmSha256,
  reason,
  changed,
  imageSha256,
  baseUrl = process.env.NODEJS_REPOSITORY_URL || "https://nodejs.eliware.org",
}) {
  const { cardUrl, report } = createReportRecord({
    runId,
    nodeVersion,
    npmVersion,
    baseDigest,
    imageDigest,
    imageId,
    rpmSha256,
    reason,
    changed,
    baseUrl,
    imageSha256,
  });
  const reportPath = await persistRunReport({ repositoryRoot, runId, report });
  await updateLatestReport({ imagePath, repositoryRoot, report });
  return { cardUrl, reportPath, report };
}
