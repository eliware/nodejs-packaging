import { mkdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import createConductorReleaseLock from "./release/lock.mjs";
import recoverStaleLock from "./lock/recovery.mjs";

export default function conductorLock({
  stateRoot,
  runId,
  createDirectory = mkdir,
  readOwner = readFile,
  writeOwner = writeFile,
  getInfo = stat,
  moveStaleLock = rename,
  isProcessAlive = (pid) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch (error) {
      if (error.code === "ESRCH") return false;
      if (error.code === "EPERM") return true;
      throw error;
    }
  },
}) {
  async function acquireLock(lockPath) {
    await createDirectory(stateRoot, { recursive: true });
    try {
      await createDirectory(lockPath);
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
      await recoverStaleLock({
        lockPath,
        runId,
        readOwner,
        getInfo,
        isProcessAlive,
        moveStaleLock,
        removeStaleLock: rm,
        heldError: new Error(`conductor lock is held: ${lockPath}`, { cause: error }),
      });
      try {
        await createDirectory(lockPath);
      } catch (createError) {
        if (createError.code === "EEXIST")
          throw new Error(`conductor lock is held: ${lockPath}`, { cause: createError });
        throw createError;
      }
    }
    try {
      await writeOwner(
        path.join(lockPath, "owner.json"),
        `${JSON.stringify({ run_id: runId, pid: process.pid, started: new Date().toISOString() }, null, 2)}\n`,
      );
    } catch (error) {
      await rm(lockPath, { recursive: true, force: true });
      throw error;
    }
    return true;
  }

  return {
    acquireLock,
    releaseLock: createConductorReleaseLock({ runId, readOwner, removeLock: rm }),
  };
}
