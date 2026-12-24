export default async function notifyConductorFailure({
  error,
  stage,
  runId,
  notifyConductor,
  log,
}) {
  try {
    await notifyConductor({
      title: `Node.js conductor ${stage} failed`,
      description:
        "The release stopped at this checkpoint. The next timer run can retry after the reported issue is fixed.",
      status: "failure",
      fields: [
        { name: "Run", value: runId },
        { name: "Stage", value: stage },
        { name: "Error", value: error.message },
      ],
    });
  } catch (notificationError) {
    log.error(`[conductor] failure notification failed: ${notificationError.message}`);
  }
}
