export default function imageVersion(args) {
  const version = args.get("version");
  if (!/^26\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version || ""))
    throw new Error("pass a stable Node.js 26 version with --version");
  return version;
}
