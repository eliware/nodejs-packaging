import createConductorLock from "./lock-factory.mjs";
import saveConductorState from "./state-file.mjs";

export default function conductorState({ stateRoot, ...options }) {
  const lock = createConductorLock({ stateRoot, ...options });
  async function saveState(value) {
    await saveConductorState(stateRoot, value);
  }

  return { ...lock, saveState };
}
