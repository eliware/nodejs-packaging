import conductorLock from "./lock.mjs";
import saveConductorState from "./state-file.mjs";

export default function conductorState({ stateRoot, runId, ...lockDependencies }) {
  const lock = conductorLock({ stateRoot, runId, ...lockDependencies });
  async function saveState(value) {
    await saveConductorState(stateRoot, value);
  }

  return { ...lock, saveState };
}
