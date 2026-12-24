import { readFile, rm } from "node:fs/promises";
import path from "node:path";

export default function createConductorReleaseLock({
  runId,
  readOwner = readFile,
  removeLock = rm,
}) {
  return async function releaseLock(lockPath) {
    let owner;
    try {
      owner = JSON.parse(await readOwner(path.join(lockPath, "owner.json"), "utf8"));
    } catch (error) {
      if (error.code === "ENOENT") return false;
      throw error;
    }
    if (owner.run_id !== runId || owner.pid !== process.pid) return false;
    await removeLock(lockPath, { recursive: true, force: true });
    return true;
  };
}
