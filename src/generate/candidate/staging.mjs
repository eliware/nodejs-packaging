import { mkdir, mkdtemp, rename, rm } from "node:fs/promises";
import path from "node:path";

export default async function withCandidateStaging(outputRoot, prepare) {
  await mkdir(path.dirname(outputRoot), { recursive: true });
  const stage = await mkdtemp(path.join(path.dirname(outputRoot), ".nodejs26-repository-"));
  const candidate = path.join(stage, "generation");
  try {
    const result = await prepare(candidate);
    await rename(candidate, outputRoot);
    return result;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}
