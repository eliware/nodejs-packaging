import { randomUUID } from "node:crypto";
import path from "node:path";
import { rm } from "node:fs/promises";

export default async function recoverStaleLock({
  lockPath,
  runId,
  readOwner,
  getInfo,
  isProcessAlive,
  moveStaleLock,
  removeStaleLock = rm,
  heldError,
}) {
  let stale = false;
  try {
    const owner = JSON.parse(await readOwner(path.join(lockPath, "owner.json"), "utf8"));
    stale = !Number.isSafeInteger(owner.pid) || owner.pid < 1 || !(await isProcessAlive(owner.pid));
  } catch (ownerError) {
    if (ownerError.code === "ENOENT") {
      const lockInfo = await getInfo(lockPath);
      stale = Date.now() - lockInfo.mtimeMs > 5 * 60 * 1000;
    } else if (ownerError instanceof SyntaxError) stale = false;
    else throw ownerError;
  }
  if (!stale) throw heldError;
  const stalePath = `${lockPath}.stale-${runId}-${randomUUID()}`;
  try {
    await moveStaleLock(lockPath, stalePath);
  } catch (moveError) {
    if (moveError.code === "ENOENT") throw heldError;
    throw moveError;
  }
  await removeStaleLock(stalePath, { recursive: true, force: true });
}
