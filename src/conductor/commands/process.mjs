import { spawn } from "node:child_process";
import collectProcessOutput from "./output.mjs";
import formatProcessFailure from "./process-failure.mjs";

export default function runProcess(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = (options.spawnProcess || spawn)(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: options.stdio,
    });
    const output = collectProcessOutput(child, options.onStdout, options.onStderr);
    let processError;
    let errorHandling;
    child.once("error", (error) => {
      processError = error;
      errorHandling = Promise.resolve().then(() => options.onError?.(error));
    });
    child.once("close", async (code, signal) => {
      if (processError) {
        try {
          await errorHandling;
          reject(processError);
        } catch (loggingError) {
          reject(loggingError);
        }
        return;
      }
      try {
        const failureDetail = (await options.onExit?.({ code, signal, ...output })) || "";
        if (code === 0) resolve({ code, ...output });
        else
          reject(
            new Error(
              formatProcessFailure({
                command,
                code,
                signal,
                failureDetail,
                failureName: options.failureName,
              }),
            ),
          );
      } catch (error) {
        reject(error);
      }
    });
  });
}
