import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import createLeaseClient from "../../kubernetes/lease-client.mjs";
import updateWorkerLease from "./lease/worker.mjs";

export default function builderLease(name, holder, options = {}) {
  const execute = options.execute || execFileSync;
  const read = options.read || readFileSync;
  const directory = options.directory || "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/arc-build/leases/${name}`;

  const request = createLeaseClient({ url, apiName: "Lease", execute, read, directory });

  return (action) => {
    const lease = request("GET");
    return updateWorkerLease(lease, holder, action, request);
  };
}
