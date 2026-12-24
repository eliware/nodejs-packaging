import { spawn } from "node:child_process";

export default function spawnCommandProcess(command, args, options) {
  return (options.spawnProcess || spawn)(command, args, {
    cwd: options.cwd,
    env: options.env,
    stdio: options.stdio,
    ...(options.signal ? { signal: options.signal } : {}),
  });
}
