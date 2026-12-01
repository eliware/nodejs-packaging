import path from "node:path";
import { expect, jest, test } from "@jest/globals";
import memoryFilesystemFixture from "../../../test-fixtures/memory-fs.mjs";

const { createMemoryFs } = memoryFilesystemFixture();
const fs = createMemoryFs();
jest.unstable_mockModule("node:fs/promises", () => fs);
const { default: writeRepositoryToolLog } =
  await import("../../../src/publish/repository-tools/log.mjs");

test("writes accumulated output with secrets redacted", async () => {
  const root = "/virtual/repository-tools";
  await writeRepositoryToolLog({
    output: ["tool completed with private-token-value"],
    stagingRoot: root,
    env: {
      API_TOKEN: "private-token-value",
      NODEJS_CONDUCTOR_LOG_DIR: "/virtual/logs",
      NODEJS_CONDUCTOR_RUN_ID: "run-1",
    },
  });
  const log = await fs.readFile(
    path.join(root, "metadata/logs/run-1/repository-tools.log"),
    "utf8",
  );
  expect(log).toContain("Command: repository tools");
  expect(log).toContain("[REDACTED]");
  expect(log).not.toContain("private-token-value");
});

test("skips writing when log context is missing", async () => {
  await expect(
    writeRepositoryToolLog({ output: ["done"], stagingRoot: "/virtual", env: {} }),
  ).resolves.toBeUndefined();
});
