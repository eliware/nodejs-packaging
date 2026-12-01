import { randomUUID } from "node:crypto";
import { rm } from "node:fs/promises";

export default async function withTemporaryFile(destination, action, dependencies = {}) {
  const remove = dependencies.rm || rm;
  const createId = dependencies.randomUUID || randomUUID;
  const temporaryPath = `${destination}.${createId()}.part`;
  try {
    return await action(temporaryPath);
  } finally {
    await remove(temporaryPath, { force: true });
  }
}
