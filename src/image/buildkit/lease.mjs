import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import createLeaseClient from "../../kubernetes/lease-client.mjs";

export default function builderLease(name, holder, options = {}) {
  const execute = options.execute || execFileSync;
  const read = options.read || readFileSync;
  const directory = options.directory || "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/arc-build/leases/${name}`;

  const request = createLeaseClient({ url, apiName: "Lease", execute, read, directory });

  return (action) => {
    const lease = request("GET");
    const spec = (lease.spec ??= {});
    if (action === "claim" ? spec.holderIdentity : spec.holderIdentity !== holder) return false;
    const time = new Date().toISOString().replace("Z", "000Z");
    if (action === "claim") spec.acquireTime = time;
    spec.holderIdentity = action === "release" ? "" : holder;
    spec.renewTime = time;
    spec.leaseDurationSeconds = 90;
    return Boolean(request("PUT", lease));
  };
}
