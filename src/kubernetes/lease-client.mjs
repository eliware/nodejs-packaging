import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export default function createLeaseClient({
  url,
  apiName,
  directory = "/var/run/secrets/kubernetes.io/serviceaccount",
  execute = execFileSync,
  read = readFileSync,
}) {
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
    if (status !== "200" && status !== "201") throw new Error(`${apiName} API status ${status}`);
    return JSON.parse(response.slice(0, split));
  };
}
