import conductorLock from "./lock.mjs";
import publicationLock from "./publication-lock.mjs";

export default function createConductorLock({
  stateRoot,
  runId,
  env = process.env,
  ...lockDependencies
}) {
  if (env.KUBERNETES_SERVICE_HOST && !env.NODEJS_PUBLICATION_LEASE)
    throw new Error("Kubernetes runs require a publication Lease");
  if (env.NODEJS_PUBLICATION_LEASE)
    return publicationLock({
      runId,
      name: env.NODEJS_PUBLICATION_LEASE,
      namespace: env.NODEJS_PUBLICATION_NAMESPACE,
      ...lockDependencies,
    });
  return conductorLock({ stateRoot, runId, ...lockDependencies });
}
