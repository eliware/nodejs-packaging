import { spawn } from "node:child_process";

export default function runBuild(command, args, signal, launch = spawn) {
  return new Promise((resolve, reject) => {
    const child = launch(command, args, { signal, stdio: "inherit" });
    child.once("error", reject);
    child.once("close", (status) => {
      if (status === 0) resolve();
      else reject(new Error(`${command} exited with status ${status}`));
    });
  });
}
