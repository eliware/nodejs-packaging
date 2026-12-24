export default function createPublicationLeaseRequest({ namespace, name, execute, read }) {
  const directory = "/var/run/secrets/kubernetes.io/serviceaccount";
  const url = `https://kubernetes.default.svc/apis/coordination.k8s.io/v1/namespaces/${namespace}/leases/${name}`;

  return function request(method, body) {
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
  };
}
