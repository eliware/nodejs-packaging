export default async function runWithBuildkitLease(task, host, lease, interval, clear) {
  const controller = new AbortController();
  let renewalError;
  const timer = interval(() => {
    try {
      if (!lease("renew")) throw new Error("BuildKit Lease ownership changed");
    } catch (error) {
      renewalError = error;
      controller.abort();
    }
  }, 15000);
  let result;
  let taskError;
  try {
    const abortTask = new Promise((_, reject) => {
      controller.signal.addEventListener("abort", () => reject(renewalError), { once: true });
    });
    result = await Promise.race([
      abortTask,
      Promise.resolve().then(() => task(host, controller.signal)),
    ]);
  } catch (error) {
    taskError = error;
  }
  clear(timer);
  if (!renewalError) {
    try {
      if (!lease("release")) throw new Error("BuildKit Lease ownership changed");
    } catch (releaseError) {
      if (taskError)
        taskError = new AggregateError(
          [taskError, releaseError],
          "BuildKit task and Lease release both failed",
        );
      else taskError = releaseError;
    }
  }
  if (taskError) throw taskError;
  return result;
}
