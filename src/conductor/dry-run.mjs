export default function formatDryRunStatus(plan) {
  return `[conductor] dry-run passed; ${plan.noOp ? "no build is needed" : `would build RPM=${plan.buildRpm} and image=${plan.buildImage}`}`;
}
