import updateLatestCard from "./latest/card.mjs";
import updateLatestReportPointer from "./latest/report.mjs";

export default async function updateLatestReport({ imagePath, repositoryRoot, report }) {
  await updateLatestCard(imagePath, repositoryRoot);
  await updateLatestReportPointer(repositoryRoot, report);
}
