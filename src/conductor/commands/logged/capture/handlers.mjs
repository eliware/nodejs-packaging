import handleCaptureError from "./error-handler.mjs";
import createStreamOutput from "../stream-output.mjs";
import createCaptureExitHandler from "./exit-handler.mjs";

export default function createCaptureHandlers(options = {}) {
  const environment = options.env || process.env;
  return {
    ...createStreamOutput(options),
    onError: (error) => handleCaptureError(error, options, environment),
    onExit: createCaptureExitHandler(options, environment),
  };
}
