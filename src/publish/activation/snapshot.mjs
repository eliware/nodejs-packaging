import { lstat } from "node:fs/promises";
import createSnapshotState from "./snapshot/create.mjs";
import restoreSnapshot from "./snapshot/restore.mjs";
import cleanupSnapshot from "./snapshot/cleanup.mjs";

export default async function createActivationSnapshot(destinations, inspectPointer = lstat) {
  const previous = await createSnapshotState(destinations, inspectPointer);
  return {
    restore: (files) => restoreSnapshot(previous, files),
    cleanup: () => cleanupSnapshot(previous),
  };
}
