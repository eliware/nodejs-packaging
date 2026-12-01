import handleCaptureError from "./error-handler.mjs";
import createCaptureExitHandler from "./exit-handler.mjs";

export default function createCaptureCallbacks(options = {}) {
  const environment = options.env || process.env;
  return {
    onError: (error) => handleCaptureError(error, options, environment),
    onExit: createCaptureExitHandler(options, environment),
  };
}
