import { randomUUID } from "node:crypto";

export default function createConductorRunId(now = new Date(), uuid = randomUUID()) {
  return `${now.toISOString().replace(/[-:.TZ]/g, "")}-${uuid.slice(0, 8)}`;
}
