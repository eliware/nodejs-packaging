import { cp, lstat, readlink, rm } from "node:fs/promises";
import { randomUUID } from "node:crypto";

export default async function createSnapshotState(destinations, inspectPointer = lstat) {
  const previous = new Map();
  try {
    for (const destination of destinations) {
      if (previous.has(destination)) continue;
      try {
        if ((await inspectPointer(destination)).isSymbolicLink())
          previous.set(destination, { type: "symlink", target: await readlink(destination) });
        else {
          const backup = `${destination}.rollback-${process.pid}-${randomUUID()}`;
          await rm(backup, { recursive: true, force: true });
          await cp(destination, backup, { recursive: true });
          previous.set(destination, { type: "path", backup });
        }
      } catch (error) {
        if (error.code === "ENOENT") previous.set(destination, { type: "missing" });
        else throw error;
      }
    }
  } catch (error) {
    await Promise.allSettled(
      [...previous.values()]
        .filter((snapshot) => snapshot.type === "path")
        .map((snapshot) => rm(snapshot.backup, { recursive: true, force: true })),
    );
    throw error;
  }
  return previous;
}
