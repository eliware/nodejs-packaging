import { cp, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import publishFilesystemModule from "./filesystem.mjs";
import loadReleaseInput from "./release/input.mjs";
import prepareReleaseGeneration from "./release/generation.mjs";
import activateGeneration from "./activate-generation.mjs";
import pruneGenerations from "./retention.mjs";
import copyReleaseLogs from "./release/logs.mjs";
import assertSafeRepositoryPaths from "./release/paths.mjs";
import loadReleaseRpmInput from "./release/rpm-input.mjs";
import createRepositoryToolRunner from "./release/repository-tool-runner.mjs";
import writeReleaseResult from "./release/result.mjs";
const files = publishFilesystemModule();
export default async function main(argv = process.argv.slice(2)) {
  const { candidateRoot, repositoryRoot, keyFingerprint, gpgHome } = loadReleaseInput(argv);

  const { generationId, rpmName } = await loadReleaseRpmInput(candidateRoot);
  const stagingRoot = path.join(repositoryRoot, ".generations", `.staging-${generationId}`);
  const finalRoot = path.join(repositoryRoot, ".generations", generationId);
  if ((await files.exists(finalRoot)) || (await files.exists(stagingRoot)))
    throw new Error(`generation already exists: ${generationId}`);
  await mkdir(path.dirname(stagingRoot), { recursive: true });
  await cp(candidateRoot, stagingRoot, { recursive: true });
  await copyReleaseLogs(stagingRoot);

  let activated = false;
  const repositoryToolOutput = [];
  const runTool = createRepositoryToolRunner({ stagingRoot, output: repositoryToolOutput });
  try {
    const { rpmSha256 } = await prepareReleaseGeneration({
      stagingRoot,
      rpmName,
      generationId,
      keyFingerprint,
      gpgHome,
      run: runTool,
      files,
    });

    await assertSafeRepositoryPaths(repositoryRoot);
    await rename(stagingRoot, finalRoot);
    await activateGeneration({
      repositoryRoot,
      generationRoot: finalRoot,
      files,
      rootFiles: [
        {
          source: "keys/RPM-GPG-KEY-ELIWARE-NODEJS",
          destination: "keys/RPM-GPG-KEY-ELIWARE-NODEJS",
        },
        { source: "nodejs26.repo", destination: "nodejs26.repo" },
      ],
    });
    activated = true;
    await pruneGenerations(repositoryRoot, generationId);
    writeReleaseResult({ generationId, repositoryRoot, rpmSha256, keyFingerprint });
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true });
    if (!activated && !(error instanceof AggregateError))
      await rm(finalRoot, { recursive: true, force: true });
    throw error;
  }
}
