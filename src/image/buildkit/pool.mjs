import { randomUUID } from "node:crypto";
import builderLease from "./lease.mjs";
import runWithBuildkitLease from "./run-with-lease.mjs";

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
      return runWithBuildkitLease(task, `tcp://${name}.arc-build.svc:1234`, lease, interval, clear);
    }
    if (attempt < 12) await sleep(5000);
  }
  throw new Error("No BuildKit worker became available");
}
