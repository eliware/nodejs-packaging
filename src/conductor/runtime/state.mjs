import conductorLock from "./lock.mjs";
import saveConductorState from "./state-file.mjs";
import publicationLock from "./publication-lock.mjs";

export default function conductorState({
  stateRoot,
  runId,
  env = process.env,
  ...lockDependencies
}) {
  if (env.KUBERNETES_SERVICE_HOST && !env.NODEJS_PUBLICATION_LEASE)
    throw new Error("Kubernetes runs require a publication Lease");
  const lock = env.NODEJS_PUBLICATION_LEASE
    ? publicationLock({
        runId,
        name: env.NODEJS_PUBLICATION_LEASE,
        namespace: env.NODEJS_PUBLICATION_NAMESPACE,
        ...lockDependencies,
      })
    : conductorLock({ stateRoot, runId, ...lockDependencies });
  async function saveState(value) {
    await saveConductorState(stateRoot, value);
  }

  return { ...lock, saveState };
}
