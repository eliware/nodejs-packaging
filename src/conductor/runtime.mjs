import conductorState from "./runtime/state.mjs";
import conductorRepository from "./runtime/repository.mjs";
import conductorCommands from "./runtime/commands.mjs";

export default function conductorRuntime({
  root,
  stateRoot,
  repositoryRoot,
  baseImage,
  runId,
  notifyConductor,
  commands,
}) {
  async function checkpoint(title, description, fields) {
    console.log(`[conductor] checkpoint passed: ${title}`);
    await notifyConductor({
      title,
      description,
      status: "success",
      fields: [{ name: "Run", value: runId }, ...fields],
    });
  }

  const state = conductorState({ stateRoot, runId });
  return {
    ...state,
    ...conductorRepository({
      repositoryRoot,
      baseImage,
      runCommand: commands.runCommand,
      runCommandCapture: commands.runCommandCapture,
    }),
    ...conductorCommands({ root, commands, runId, signal: state.signal }),
    checkpoint,
  };
}
