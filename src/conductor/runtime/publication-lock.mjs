import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import createPublicationLeaseRequest from "./publication-lease/request.mjs";

export default function publicationLock({ runId, namespace, name, execute, read }) {
  const label = /^[a-z0-9](?:[-a-z0-9]*[a-z0-9])?$/;
  if (!label.test(namespace || "") || !label.test(name || "") || !runId)
    throw new Error("Publication lock requires a namespace, Lease name, and run ID");

  const request = createPublicationLeaseRequest({
    namespace,
    name,
    execute: execute || execFileSync,
    read: read || readFileSync,
  });

  async function acquireLock() {
    const lease = request("GET");
    if (!lease || lease.spec?.holderIdentity) throw new Error("Publication lock is held");
    const spec = (lease.spec ??= {});
    spec.holderIdentity = runId;
    spec.acquireTime = new Date().toISOString().replace("Z", "000Z");
    spec.renewTime = spec.acquireTime;
    if (!request("PUT", lease)) throw new Error("Publication lock is held");
    return true;
  }

  async function releaseLock() {
    const lease = request("GET");
    if (!lease || lease.spec?.holderIdentity !== runId)
      throw new Error("Publication lock ownership changed");
    lease.spec.holderIdentity = "";
    lease.spec.renewTime = new Date().toISOString().replace("Z", "000Z");
    if (!request("PUT", lease)) throw new Error("Publication lock ownership changed");
    return true;
  }

  return { acquireLock, releaseLock };
}
