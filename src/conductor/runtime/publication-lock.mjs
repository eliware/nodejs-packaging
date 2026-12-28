import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import createPublicationLeaseRequest from "./publication-lease/request.mjs";

export default function publicationLock({
  runId,
  namespace,
  name,
  execute,
  read,
  interval = setInterval,
  clear = clearInterval,
}) {
  const label = /^[a-z0-9](?:[-a-z0-9]*[a-z0-9])?$/;
  if (!label.test(namespace || "") || !label.test(name || "") || !runId)
    throw new Error("Publication lock requires a namespace, Lease name, and run ID");

  const request = createPublicationLeaseRequest({
    namespace,
    name,
    execute: execute || execFileSync,
    read: read || readFileSync,
  });
  let renewalTimer;
  let renewalError;
  const leaseController = new AbortController();

  function leaseExpired(spec) {
    const renewedAt = Date.parse(spec?.renewTime || spec?.acquireTime || "");
    const duration = spec?.leaseDurationSeconds;
    return (
      Number.isFinite(renewedAt) &&
      Number.isFinite(duration) &&
      duration > 0 &&
      Date.now() >= renewedAt + duration * 1000
    );
  }

  function ownsLease(lease, expectedSpec, previousResourceVersion) {
    return Boolean(
      lease?.spec?.holderIdentity === expectedSpec.holderIdentity &&
      lease.spec?.acquireTime === expectedSpec.acquireTime &&
      lease.spec?.renewTime === expectedSpec.renewTime &&
      lease.spec?.leaseDurationSeconds === expectedSpec.leaseDurationSeconds &&
      lease.metadata?.resourceVersion &&
      (previousResourceVersion === undefined ||
        lease.metadata.resourceVersion !== previousResourceVersion),
    );
  }

  function renewLock() {
    const lease = request("GET");
    if (!lease || lease.spec?.holderIdentity !== runId)
      throw new Error("Publication lock ownership changed");
    lease.spec.renewTime = new Date().toISOString().replace("Z", "000Z");
    const updated = request("PUT", lease);
    if (!ownsLease(updated, lease.spec, lease.metadata.resourceVersion))
      throw new Error("Publication lock ownership changed");
    renewalError = undefined;
  }

  async function acquireLock() {
    const lease = request("GET");
    if (!lease || (lease.spec?.holderIdentity && !leaseExpired(lease.spec)))
      throw new Error("Publication lock is held");
    const spec = (lease.spec ??= {});
    spec.holderIdentity = runId;
    spec.acquireTime = new Date().toISOString().replace("Z", "000Z");
    spec.renewTime = spec.acquireTime;
    spec.leaseDurationSeconds = 90;
    const claimed = request("PUT", lease);
    if (!ownsLease(claimed, lease.spec, lease.metadata.resourceVersion))
      throw new Error("Publication lock is held");
    renewalTimer = interval(() => {
      try {
        renewLock();
      } catch (error) {
        renewalError = error;
        leaseController.abort(error);
      }
    }, 15000);
    renewalTimer?.unref?.();
    return true;
  }

  async function releaseLock() {
    if (renewalTimer) clear(renewalTimer);
    renewalTimer = undefined;
    const previousRenewalError = renewalError;
    try {
      const lease = request("GET");
      if (!lease) throw new Error("Publication lock ownership changed");
      if (!lease.spec?.holderIdentity) {
        if (previousRenewalError) throw previousRenewalError;
        return false;
      }
      if (lease.spec.holderIdentity !== runId)
        throw new Error("Publication lock ownership changed");
      lease.spec.holderIdentity = "";
      lease.spec.renewTime = new Date().toISOString().replace("Z", "000Z");
      if (!request("PUT", lease)) throw new Error("Publication lock ownership changed");
    } catch (releaseError) {
      if (previousRenewalError)
        throw new AggregateError([previousRenewalError, releaseError], releaseError.message);
      throw releaseError;
    }
    if (previousRenewalError) throw previousRenewalError;
    return true;
  }

  return { acquireLock, releaseLock, signal: leaseController.signal };
}
