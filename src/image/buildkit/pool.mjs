import { randomUUID } from "node:crypto";
import builderLease from "./lease.mjs";

export default async function withBuilder(task, options = {}) {
  const leaseFactory = options.leaseFactory || builderLease;
  const sleep = options.sleep || ((ms) => new Promise((resolve) => setTimeout(resolve, ms)));
  const interval = options.interval || setInterval;
  const clear = options.clear || clearInterval;
  const holder = randomUUID();
  for (let attempt = 0; attempt < 13; attempt += 1) {
    for (const name of ["buildkit-1", "buildkit-2", "buildkit-3"]) {
      const lease = leaseFactory(name, holder);
      if (!lease("claim")) continue;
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
          Promise.resolve().then(() => task(`tcp://${name}.arc-build.svc:1234`, controller.signal)),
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
    if (attempt < 12) await sleep(5000);
  }
  throw new Error("No BuildKit worker became available");
}
