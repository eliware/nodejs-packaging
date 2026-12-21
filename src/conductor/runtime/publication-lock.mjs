import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export default function publicationLock({
  runId,
  namespace,
  name,
  execute = execFileSync,
  read = readFileSync,
}) {
  const label = /^[a-z0-9](?:[-a-z0-9]*[a-z0-9])?$/;
  if (!label.test(namespace || "") || !label.test(name || "") || !runId)
    throw new Error("Publication lock requires a namespace, Lease name, and run ID");

  const directory = "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/${namespace}/leases/${name}`;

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
    if (status !== "200" && status !== "201")
      throw new Error(`Publication Lease API status ${status}`);
    const lease = JSON.parse(response.slice(0, split));
    if (!lease.metadata?.resourceVersion)
      throw new Error("Publication Lease has no resource version");
    return lease;
  }

  async function acquireLock() {
    const lease = request("GET");
    if (!lease || lease.spec?.holderIdentity) throw new Error("Publication lock is held");
    const spec = (lease.spec ??= {});
    spec.holderIdentity = runId;
    spec.acquireTime = new Date().toISOString().replace("Z", "000Z");
    spec.renewTime = spec.acquireTime;
    if (!request("PUT", lease)) throw new Error("Publication lock is held");
    return true;
  }

  async function releaseLock() {
    const lease = request("GET");
    if (!lease || lease.spec?.holderIdentity !== runId)
      throw new Error("Publication lock ownership changed");
    lease.spec.holderIdentity = "";
    lease.spec.renewTime = new Date().toISOString().replace("Z", "000Z");
    if (!request("PUT", lease)) throw new Error("Publication lock ownership changed");
    return true;
  }

  return { acquireLock, releaseLock };
}
