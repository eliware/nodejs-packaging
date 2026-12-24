import path from "node:path";
import { fileURLToPath } from "node:url";

export default function resolveProjectRoot(moduleUrl) {
  return path.resolve(path.dirname(fileURLToPath(moduleUrl)), "..");
}
