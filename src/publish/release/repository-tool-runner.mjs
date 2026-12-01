import runRepositoryTool from "../repository-tools.mjs";

export default function createRepositoryToolRunner({
  stagingRoot,
  output,
  run = runRepositoryTool,
}) {
  return (command, args, extraEnv = {}) => run({ command, args, extraEnv, stagingRoot, output });
}
