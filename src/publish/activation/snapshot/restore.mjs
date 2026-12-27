import { rename, rm } from "node:fs/promises";

export default async function restoreSnapshot(previous, files) {
  const errors = [];
  for (const destination of [...previous.keys()].reverse()) {
    const snapshot = previous.get(destination);
    try {
      if (snapshot.type === "missing") await rm(destination, { recursive: true, force: true });
      else if (snapshot.type === "symlink")
        await files.restorePointer(destination, snapshot.target);
      else {
        await rm(destination, { recursive: true, force: true });
        await rename(snapshot.backup, destination);
      }
    } catch (error) {
      errors.push(error);
    }
  }
  return errors;
}
