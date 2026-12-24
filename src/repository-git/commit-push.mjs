import { spawnSync } from "node:child_process";
import writeRepositoryOutput from "./output.mjs";
import pullLiveRepository from "./pull-live.mjs";
import createRepositoryGitCommand from "./command.mjs";
import hasRepositoryChanges from "./changes.mjs";

export default function commitAndPushRepository({
  repositoryRoot,
  liveRepositoryRoot,
  remote,
  branch,
  userName,
  userEmail,
  generation,
  run = spawnSync,
}) {
  const runGit = createRepositoryGitCommand(repositoryRoot, run);
  const paths = [".generations", "el10", "keys", "metadata", "nodejs26.repo"];
  const status = runGit(["status", "--porcelain=v1", "--", ...paths]);
  let commitOutput = "";
  if (!hasRepositoryChanges(status.stdout)) {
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
