export default function reportReportingError(error, log) {
  log.error(`[conductor] failure reporting failed: ${error.message}`);
}
