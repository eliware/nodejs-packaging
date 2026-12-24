import notifyConductorFailure from "./notify.mjs";

export default async function reportConductorFailure({
  error,
  stage,
  dryRun,
  runId,
  notifyConductor,
  log,
  service = process.env.NODEJS_CONDUCTOR_SERVICE,
}) {
  log.error(`[conductor] ${stage} failed: ${error.message}`);
  if (!dryRun && service !== "true")
    await notifyConductorFailure({ error, stage, runId, notifyConductor, log });
}
