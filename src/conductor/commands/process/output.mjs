import collectChildOutput from "./output/collect.mjs";
import createOutputHandlers from "./output/handlers.mjs";

export default function collectProcessOutput(child, onStdout, onStderr) {
  const output = { stdout: "", stderr: "" };
  const handlers = createOutputHandlers(onStdout, onStderr);
  collectChildOutput(child, output, handlers.stdout, handlers.stderr);
  Object.defineProperty(output, "waitForHandlers", {
    value: handlers.wait,
  });
  return output;
}
