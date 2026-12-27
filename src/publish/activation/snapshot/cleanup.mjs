import { rm } from "node:fs/promises";

export default function cleanupSnapshot(previous) {
  return Promise.allSettled(
    [...previous.values()]
      .filter((snapshot) => snapshot.type === "path")
      .map((snapshot) => rm(snapshot.backup, { recursive: true, force: true })),
  );
}
