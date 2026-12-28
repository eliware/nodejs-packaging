import rollbackGeneration from "./run.mjs";
import resolveRollbackInput from "./input.mjs";

export default async function rollbackRepository(argv = process.argv.slice(2), env = process.env) {
  const { generation, root, keyFingerprint, gpgHome } = resolveRollbackInput(argv, env);
  return rollbackGeneration(root, generation, { keyFingerprint, gpgHome });
}
