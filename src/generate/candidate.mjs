import pathExists from "./existence.mjs";
import writeReleaseRecords from "./records.mjs";
import finalizeCandidate from "./candidate/finalize.mjs";
import withCandidateStaging from "./candidate/staging.mjs";
import prepareCandidateRpm from "./candidate/rpm-input.mjs";
import writeRepositoryIndex from "./write-index.mjs";
export default async function generateCandidate({
  root,
  version,
  generationId,
  outputRoot,
  rpmPath,
  rpmRecord,
  sourceInput,
  now,
}) {
  if (await pathExists(outputRoot))
    throw new Error(`candidate output already exists: ${outputRoot}`);
  return withCandidateStaging(outputRoot, async (candidate) => {
    const { rpmDirectory, rpmSha256, rpmRecordUpdated } = await prepareCandidateRpm({
      root,
      candidate,
      rpmPath,
      rpmRecord,
    });

    await writeReleaseRecords({
      candidate,
      root,
      version,
      generationId,
      rpmRecordUpdated,
      sourceInput,
      now,
    });
    await finalizeCandidate({
      candidate,
      rpmDirectory,
      rpmSha256,
      rpmRecord,
      generationId,
      generated: now,
    });
    await writeRepositoryIndex({ directory: candidate, generated: now.toISOString() });
    return { output: outputRoot, generation_id: generationId, rpm: rpmRecordUpdated };
  });
}
