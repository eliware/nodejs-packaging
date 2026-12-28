import path from "node:path";

export default function processFailureName(command, failureName) {
  return failureName || path.basename(command);
}
