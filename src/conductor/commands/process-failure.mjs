import path from "node:path";

export default function formatProcessFailure({
  command,
  code,
  signal,
  failureDetail,
  failureName,
}) {
  return `${failureName || path.basename(command)} exited with code ${code ?? "signal"} ${signal || ""}${failureDetail}`;
}
