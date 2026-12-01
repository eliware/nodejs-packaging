import createStreamOutput from "../stream-output.mjs";
import createCaptureCallbacks from "./callbacks.mjs";

export default function createCaptureHandlers(options = {}) {
  return {
    ...createStreamOutput(options),
    ...createCaptureCallbacks(options),
  };
}
