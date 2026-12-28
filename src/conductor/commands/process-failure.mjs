import processFailureName from "./process/name.mjs";

export default function formatProcessFailure({
  command,
  code,
  signal,
  failureDetail,
  failureName,
}) {
  return `${processFailureName(command, failureName)} exited with code ${code ?? "signal"} ${signal || ""}${failureDetail}`;
}
