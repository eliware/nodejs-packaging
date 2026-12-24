export default async function rollbackActivation(error, snapshot, files) {
  const rollbackErrors = await snapshot.restore(files);
  if (rollbackErrors.length)
    throw new AggregateError([error, ...rollbackErrors], "generation activation rollback failed");
  const rollbackError = error instanceof Error ? error : new Error(String(error), { cause: error });
  rollbackError.activationRolledBack = true;
  throw rollbackError;
}
