import createLeaseClient from "../../../kubernetes/lease-client.mjs";

export default function createPublicationLeaseRequest({ namespace, name, execute, read }) {
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/${namespace}/leases/${name}`;
  const request = createLeaseClient({ url, apiName: "Publication Lease", execute, read });
  return function requestPublicationLease(method, body) {
    const lease = request(method, body);
    if (lease && !lease.metadata?.resourceVersion)
      throw new Error("Publication Lease has no resource version");
    return lease;
  };
}
