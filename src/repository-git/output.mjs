export default function writeRepositoryOutput(
  { commitOutput = "", pushOutput = "", generation },
  write = (text) => process.stdout.write(text),
  log = (message) => console.log(message),
) {
  if (commitOutput) write(commitOutput);
  if (pushOutput) write(pushOutput);
  log(`[repo-git] pushed generation ${generation}`);
}
