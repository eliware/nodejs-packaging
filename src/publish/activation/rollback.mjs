export default async function rollbackActivation(error, snapshot, files) {
  const rollbackErrors = await snapshot.restore(files);
  if (rollbackErrors.length)
    throw new AggregateError([error, ...rollbackErrors], "generation activation rollback failed");
  throw error;
}
