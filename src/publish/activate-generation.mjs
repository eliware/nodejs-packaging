import path from "node:path";
import copyRootFiles from "./root-files.mjs";
import createActivationSnapshot from "./activation/snapshot.mjs";
import rollbackActivation from "./activation/rollback.mjs";
import createActivationPlan from "./activation/plan.mjs";

export default async function activateGeneration({
  repositoryRoot,
  generationRoot,
  files,
  rootFiles = [],
  inspectPointer,
}) {
  const { pointers, metadataFiles, destinations } = createActivationPlan({
    repositoryRoot,
    generationRoot,
    rootFiles,
  });
  const metadataRoot = path.join(repositoryRoot, "metadata");
  const snapshot = await createActivationSnapshot(destinations, inspectPointer);
  try {
    for (const [pointer, target] of pointers) await files.replacePointer(pointer, target);
    await copyRootFiles({ repositoryRoot, generationRoot, rootFiles });
    for (const name of metadataFiles)
      await files.atomicCopy(
        path.join(generationRoot, "metadata", name),
        path.join(metadataRoot, name),
      );
  } catch (error) {
    await rollbackActivation(error, snapshot, files);
  }
  await snapshot.cleanup();
}
