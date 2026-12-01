import { cp, lstat, readlink, rename, rm } from "node:fs/promises";
import path from "node:path";

export default async function createActivationSnapshot(destinations, inspectPointer = lstat) {
  const previous = new Map();
  for (const destination of destinations) {
    if (previous.has(destination)) continue;
    try {
      if ((await inspectPointer(destination)).isSymbolicLink())
        previous.set(destination, { type: "symlink", target: await readlink(destination) });
      else {
        const backup = `${destination}.rollback-${process.pid}`;
        await rm(backup, { recursive: true, force: true });
        await cp(destination, backup, { recursive: true });
        previous.set(destination, { type: "path", backup });
      }
    } catch (error) {
      if (error.code === "ENOENT") previous.set(destination, { type: "missing" });
      else throw error;
    }
  }
  return {
    restore: async (files) => {
      const errors = [];
      for (const destination of [...previous.keys()].reverse()) {
        const snapshot = previous.get(destination);
        try {
          if (snapshot.type === "missing") await rm(destination, { recursive: true, force: true });
          else if (snapshot.type === "symlink")
            await files.replacePointer(
              destination,
              path.resolve(path.dirname(destination), snapshot.target),
            );
          else {
            await rm(destination, { recursive: true, force: true });
            await rename(snapshot.backup, destination);
          }
        } catch (error) {
          errors.push(error);
        }
      }
      return errors;
    },
    cleanup: async () =>
      Promise.allSettled(
        [...previous.values()]
          .filter((snapshot) => snapshot.type === "path")
          .map((snapshot) => rm(snapshot.backup, { recursive: true, force: true })),
      ),
  };
}
