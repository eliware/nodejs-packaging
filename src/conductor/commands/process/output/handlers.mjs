export default function createOutputHandlers(onStdout, onStderr) {
  const pending = new Set();
  const errors = [];

  function dispatch(handler, chunk) {
    if (!handler) return;
    try {
      const result = handler(chunk);
      if (result && typeof result.then === "function") {
        const current = Promise.resolve(result)
          .catch((error) => errors.push(error))
          .finally(() => pending.delete(current));
        pending.add(current);
      }
    } catch (error) {
      errors.push(error);
    }
  }

  return {
    stdout: (chunk) => dispatch(onStdout, chunk),
    stderr: (chunk) => dispatch(onStderr, chunk),
    wait: async () => {
      await Promise.all(pending);
      if (errors.length > 0) throw errors[0];
    },
  };
}
