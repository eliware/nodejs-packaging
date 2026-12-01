import { stat } from "node:fs/promises";

export default async function pathExists(file, statFile = stat) {
  try {
    await statFile(file);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
