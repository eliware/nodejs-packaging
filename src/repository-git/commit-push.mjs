import writeRepositoryOutput from "./output.mjs";
import pullLiveRepository from "./pull-live.mjs";
import createRepositoryGitCommand from "./command.mjs";

export default function commitAndPushRepository({
  repositoryRoot,
  liveRepositoryRoot,
  remote,
  branch,
  userName,
  userEmail,
  generation,
  run,
}) {
  const runGit = createRepositoryGitCommand(repositoryRoot, run);
  const paths = [".generations", "el10", "keys", "metadata", "nodejs26.repo"];
  const status = runGit(["status", "--porcelain=v1", "--", ...paths]);
  let commitOutput = "";
  if (!status.stdout.trim()) {
    console.log("[repo-git] no repository publication changes. Nothing to commit.");
  } else {
    runGit(["add", "--all", "--", ...paths]);
    const commit = runGit([
      "-c",
      `user.name=${userName}`,
      "-c",
      `user.email=${userEmail}`,
      "commit",
      "-m",
      `Publish Node.js repository generation ${generation}`,
      "--only",
      "--",
      ...paths,
    ]);
    commitOutput = commit.stdout;
  }
  const push = runGit(["push", remote, `${branch}:${branch}`]);
  writeRepositoryOutput({ commitOutput, pushOutput: push.stdout, generation });
  if (liveRepositoryRoot) pullLiveRepository(liveRepositoryRoot, run);
}
