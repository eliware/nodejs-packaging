import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export default function builderLease(name, holder, options = {}) {
  const execute = options.execute || execFileSync;
  const read = options.read || readFileSync;
  const directory = options.directory || "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/arc-build/leases/${name}`;

  function request(method, body) {
    const token = read(`${directory}/token`, "utf8").trim();
    const args = [
      "-q",
      "--silent",
      "--show-error",
      "--noproxy",
      "*",
      "--max-time",
      "4",
      "--cacert",
      `${directory}/ca.crt`,
      "-H",
      "@-",
      "-H",
      "Content-Type: application/json",
      "-X",
      method,
    ];
    if (body) args.push("--data-binary", JSON.stringify(body));
    args.push(url, "-w", "\n%{http_code}");
    const response = execute("curl", args, {
      input: `Authorization: Bearer ${token}\n`,
      encoding: "utf8",
      stdio: "pipe",
    });
    const split = response.lastIndexOf("\n");
    const status = response.slice(split + 1);
    if (status === "409") return null;
    if (status !== "200" && status !== "201") throw new Error(`Lease API status ${status}`);
    return JSON.parse(response.slice(0, split));
  }

  return (action) => {
    const lease = request("GET");
    const spec = (lease.spec ??= {});
    if (action === "claim" ? spec.holderIdentity : spec.holderIdentity !== holder) return false;
    const time = new Date().toISOString().replace("Z", "000Z");
    if (action === "claim") spec.acquireTime = time;
    spec.holderIdentity = action === "release" ? "" : holder;
    spec.renewTime = time;
    spec.leaseDurationSeconds = 90;
    return Boolean(request("PUT", lease));
  };
}
