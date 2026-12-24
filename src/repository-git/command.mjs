import { spawnSync } from "node:child_process";

export default function createRepositoryGitCommand(repositoryRoot, run = spawnSync) {
  return function runGit(args) {
    const result = run("git", args, {
      cwd: repositoryRoot,
      encoding: "utf8",
      maxBuffer: 16 * 1024 * 1024,
    });
    if (result.error) throw result.error;
    if (result.status !== 0)
      throw new Error(`git ${args[0]} failed: ${result.stderr || result.stdout}`);
    return result;
  };
}
