export default function pullLiveRepository(liveRepositoryRoot, run) {
  const result = run("git", ["pull", "--ff-only"], {
    cwd: liveRepositoryRoot,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`git pull failed: ${result.stderr || result.stdout}`);
  if (result.stdout) process.stdout.write(result.stdout);
  console.log("[repo-git] pulled the published branch into the live repository checkout.");
}
