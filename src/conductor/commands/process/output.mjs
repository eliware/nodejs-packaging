export default function collectProcessOutput(child, onStdout, onStderr) {
  const output = { stdout: "", stderr: "" };
  const pendingHandlers = new Set();
  const handlerErrors = [];
  const dispatch = (handler, chunk) => {
    if (!handler) return;
    try {
      const result = handler(chunk);
      if (result && typeof result.then === "function") {
        const pending = Promise.resolve(result)
          .catch((error) => handlerErrors.push(error))
          .finally(() => pendingHandlers.delete(pending));
        pendingHandlers.add(pending);
      }
    } catch (error) {
      handlerErrors.push(error);
    }
  };
  if (child.stdout)
    child.stdout.setEncoding("utf8").on("data", (chunk) => {
      output.stdout += chunk;
      dispatch(onStdout, chunk);
    });
  if (child.stderr)
    child.stderr.setEncoding("utf8").on("data", (chunk) => {
      output.stderr += chunk;
      dispatch(onStderr, chunk);
    });
  Object.defineProperty(output, "waitForHandlers", {
    value: async () => {
      await Promise.all(pendingHandlers);
      if (handlerErrors.length > 0) throw handlerErrors[0];
    },
  });
  return output;
}
