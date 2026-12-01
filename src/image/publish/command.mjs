import publishRecordedLatest from "./recorded-latest.mjs";

export default async function publishLatestImageCommand({ root, version, repository }) {
  return publishRecordedLatest({ root, version, repository });
}
