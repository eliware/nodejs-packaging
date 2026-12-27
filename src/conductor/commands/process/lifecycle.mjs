import collectProcessOutput from "./output.mjs";
import createProcessFailure from "../failure.mjs";
import spawnCommandProcess from "./spawn.mjs";

export default function runProcessLifecycle(command, args, options) {
  return new Promise((resolve, reject) => {
    const child = spawnCommandProcess(command, args, options);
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
        await output.waitForHandlers();
        const failureDetail = (await options.onExit?.({ code, signal, ...output })) || "";
        if (code === 0) resolve({ code, ...output });
        else
          reject(
            createProcessFailure({
              command,
              code,
              signal,
              failureDetail,
              failureName: options.failureName,
            }),
          );
      } catch (error) {
        reject(error);
      }
    });
  });
}
