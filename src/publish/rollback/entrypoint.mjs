import rollbackRepository from "./cli.mjs";
import reportRollbackFailure from "./failure.mjs";

export default async function main(
  argv = process.argv.slice(2),
  env = process.env,
  output = console,
) {
  try {
    const generation = await rollbackRepository(argv, env);
    output.log(`Restored ${generation}`);
  } catch (error) {
    reportRollbackFailure(error, output);
    throw error;
  }
}
