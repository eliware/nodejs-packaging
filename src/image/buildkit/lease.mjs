import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import createLeaseClient from "../../kubernetes/lease-client.mjs";

export default function builderLease(name, holder, options = {}) {
  const execute = options.execute || execFileSync;
  const read = options.read || readFileSync;
  const directory = options.directory || "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/arc-build/leases/${name}`;

  const request = createLeaseClient({ url, apiName: "Lease", execute, read, directory });

  function expired(spec) {
    const timestamp = Date.parse(spec?.renewTime || spec?.acquireTime || "");
    return (
      Number.isFinite(timestamp) &&
      Number.isFinite(spec?.leaseDurationSeconds) &&
      spec.leaseDurationSeconds > 0 &&
      Date.now() >= timestamp + spec.leaseDurationSeconds * 1000
    );
  }

  return (action) => {
    const lease = request("GET");
    const spec = (lease.spec ??= {});
    if (action === "claim" ? spec.holderIdentity && !expired(spec) : spec.holderIdentity !== holder)
      return false;
    const time = new Date().toISOString().replace("Z", "000Z");
    if (action === "claim") spec.acquireTime = time;
    spec.holderIdentity = action === "release" ? "" : holder;
    spec.renewTime = time;
    spec.leaseDurationSeconds = 90;
    return Boolean(request("PUT", lease));
  };
}
