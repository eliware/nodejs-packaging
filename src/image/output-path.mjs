import path from "node:path";

export default function resolveImageOutputPath(args, root, version) {
  return path.resolve(args.get("output") || path.join(root, "artifacts/images", version));
}
