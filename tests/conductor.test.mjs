import { expect, jest, test } from "@jest/globals";
import path from "node:path";
const discoverLatestRelease = jest.fn();
const discoverLatestNpm = jest.fn();
const prepareReleasePlan = jest.fn();
const hasDiscordWebhook = jest.fn();
const notifyConductor = jest.fn();
const generateReleaseReport = jest.fn();
const runRelease = jest.fn();
const deliverNotice = jest.fn();
jest.unstable_mockModule("../src/conductor/publication-notice.mjs", () => ({
  default: () => ({ deliver: deliverNotice }),
}));
const conductorRuntime = jest.fn();
const commands = { run: jest.fn() };
jest.unstable_mockModule("../src/discover/release.mjs", () => ({
  default: discoverLatestRelease,
}));
jest.unstable_mockModule("../src/discover/npm.mjs", () => ({ default: discoverLatestNpm }));
jest.unstable_mockModule("../src/conductor/release/plan.mjs", () => ({
  default: prepareReleasePlan,
}));
jest.unstable_mockModule("../src/discord-notifier.mjs", () => ({
  default: () => ({ hasDiscordWebhook, notifyConductor }),
}));
jest.unstable_mockModule("../src/report/generate.mjs", () => ({ default: generateReleaseReport }));
jest.unstable_mockModule("../src/conductor/release/run.mjs", () => ({ default: runRelease }));
jest.unstable_mockModule("../src/conductor/runtime.mjs", () => ({ default: conductorRuntime }));
jest.unstable_mockModule("../src/conductor/commands.mjs", () => ({ default: () => commands }));
import createConductorConfig from "../src/conductor/config.mjs";
const { default: runConductor } = await import("../src/conductor.mjs");
function execute(argv, env) {
  return runConductor(createConductorConfig(argv, env));
}
function makeRuntime() {
  return {
    checkpoint: jest.fn(),
    acquireLock: jest.fn(async () => true),
    releaseLock: jest.fn(),
    saveState: jest.fn(),
    getBaseImageDigest: jest.fn(),
    waitForPublishedRelease: jest.fn(),
    runNode: jest.fn(),
    runNodeCapture: jest.fn(),
  };
}
function plan(overrides = {}) {
  return {
    release: { node_version: "26.13.1" },
    npmRelease: { version: "12.2.3" },
    currentBaseDigest: "sha256:base",
    nodeVersion: "26.13.1",
    plan: { noOp: true, buildRpm: false, buildImage: false },
    ...overrides,
  };
}
function reset(runtime = makeRuntime()) {
  for (const mock of [
    discoverLatestRelease,
    discoverLatestNpm,
    prepareReleasePlan,
    hasDiscordWebhook,
    notifyConductor,
    generateReleaseReport,
    runRelease,
    conductorRuntime,
  ])
    mock.mockReset();
  process.exitCode = 0;
  conductorRuntime.mockReturnValue(runtime);
  hasDiscordWebhook.mockReturnValue(true);
  prepareReleasePlan.mockImplementation(async ({ setStage }) => {
    setStage("plan");
    return plan();
  });
  return runtime;
}

test("runs the dry-run plan without requiring a Discord webhook", async () => {
  const runtime = reset();
  hasDiscordWebhook.mockReturnValue(false);
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    await execute(["--dry-run"], {
      NODEJS_CONDUCTOR_STATE_ROOT: "/tmp/state/",
      NODEJS_REPOSITORY_ROOT: "/tmp/repository",
    });
    expect(conductorRuntime).toHaveBeenCalledWith(
      expect.objectContaining({
        stateRoot: path.resolve("/tmp/state"),
        repositoryRoot: path.resolve("/tmp/repository"),
        baseImage: "quay.io/centos/centos:stream10",
        commands,
      }),
    );
    expect(runtime.acquireLock).toHaveBeenCalledWith(path.join(path.resolve("/tmp/state"), "lock"));
    expect(runtime.releaseLock).toHaveBeenCalledWith(path.join(path.resolve("/tmp/state"), "lock"));
    expect(discoverLatestRelease).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(expect.stringContaining("dry-run passed; no build is needed"));
  } finally {
    log.mockRestore();
  }
});
test("uses defaults for a dry run that would build a release", async () => {
  const runtime = reset();
  prepareReleasePlan.mockImplementation(async ({ setStage }) => {
    setStage("discover");
    return plan({ plan: { noOp: false, buildRpm: true, buildImage: true } });
  });
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    await execute(["--dry-run"], {});
    expect(conductorRuntime).toHaveBeenCalledWith(
      expect.objectContaining({
        repositoryRoot: path.resolve("/var/eliware/nodejs-repository"),
        stateRoot: path.resolve("/var/lib/eliware/nodejs-packaging/conductor"),
      }),
    );
    expect(runtime.releaseLock).toHaveBeenCalled();
    expect(log).toHaveBeenCalledWith(
      expect.stringContaining("would build RPM=true and image=true"),
    );
  } finally {
    log.mockRestore();
  }
});
test("reports no updates during a wet run", async () => {
  const runtime = reset();
  await execute(["--wet-run"], {
    NODEJS_REPOSITORY_URL: "https://nodejs.eliware.org",
    NODEJS_LIVE_REPOSITORY_ROOT: "/srv/repository/live",
  });
  expect(hasDiscordWebhook).toHaveBeenCalled();
  expect(notifyConductor).toHaveBeenCalledWith(
    expect.objectContaining({
      title: "No updates available",
      status: "success",
      fields: expect.arrayContaining([
        { name: "Node.js", value: "26.13.1" },
        { name: "npm", value: "12.2.3" },
      ]),
    }),
  );
  expect(runtime.runNode.mock.calls.map(([script]) => script)).toEqual([
    "bin/commit-publish-repository.mjs",
    "bin/build-image.mjs",
  ]);
  expect(runtime.runNode).toHaveBeenCalledWith("bin/commit-publish-repository.mjs", [], {
    NODEJS_REPOSITORY_ROOT: path.resolve("/var/eliware/nodejs-repository"),
    NODEJS_LIVE_REPOSITORY_ROOT: path.resolve("/srv/repository/live"),
  });
  expect(runtime.runNode).toHaveBeenCalledWith("bin/build-image.mjs", [
    "--version",
    "26.13.1",
    "--publish-latest",
  ]);
  expect(runtime.releaseLock).toHaveBeenCalled();
  expect(deliverNotice).toHaveBeenCalledWith(expect.any(String), "26.13.1");
});
test("does not promote latest or deliver notices when repository recovery fails", async () => {
  const runtime = reset();
  deliverNotice.mockClear();
  runtime.runNode.mockRejectedValueOnce(new Error("push failed"));
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    await execute(["--wet-run"], {});
    expect(runtime.runNode).toHaveBeenCalledTimes(1);
    expect(runtime.runNode.mock.calls[0][0]).toBe("bin/commit-publish-repository.mjs");
    expect(deliverNotice).not.toHaveBeenCalled();
    expect(runtime.releaseLock).toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  } finally {
    process.exitCode = 0;
    error.mockRestore();
  }
});
test("keeps concurrent conductor invocations isolated", async () => {
  const dryRuntime = makeRuntime();
  const wetRuntime = makeRuntime();
  let releaseDryLock;
  const dryLockWait = new Promise((resolve) => {
    releaseDryLock = resolve;
  });
  dryRuntime.acquireLock.mockImplementation(async () => {
    await dryLockWait;
    return true;
  });
  conductorRuntime.mockReturnValueOnce(dryRuntime).mockReturnValueOnce(wetRuntime);
  prepareReleasePlan.mockImplementation(async () => plan());
  const log = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    const dryRun = execute(["--dry-run"], {
      NODEJS_CONDUCTOR_STATE_ROOT: "/tmp/dry-state",
    });
    const wetRun = execute(["--wet-run"], {
      NODEJS_CONDUCTOR_STATE_ROOT: "/tmp/wet-state",
    });
    await wetRun;
    releaseDryLock();
    await dryRun;
    const dryLock = path.join(path.resolve("/tmp/dry-state"), "lock");
    const wetLock = path.join(path.resolve("/tmp/wet-state"), "lock");
    expect(dryRuntime.acquireLock).toHaveBeenCalledWith(dryLock);
    expect(wetRuntime.acquireLock).toHaveBeenCalledWith(wetLock);
    expect(dryRuntime.runNode).not.toHaveBeenCalled();
    expect(wetRuntime.runNode).toHaveBeenCalledWith("bin/commit-publish-repository.mjs", [], {
      NODEJS_REPOSITORY_ROOT: path.resolve("/var/eliware/nodejs-repository"),
    });
    expect(dryRuntime.releaseLock).toHaveBeenCalledWith(dryLock);
    expect(wetRuntime.releaseLock).toHaveBeenCalledWith(wetLock);
  } finally {
    log.mockRestore();
  }
});
test("runs the release workflow when updates exist", async () => {
  const runtime = reset();
  const releasePlan = plan({
    catalog: {
      stable: { latest: { node_version: "26.13.1" } },
      images: [{ node_version: "26.13.1", digest: "previous" }],
    },
    plan: { noOp: false, buildRpm: true, buildImage: false },
  });
  prepareReleasePlan.mockImplementation(async ({ setStage }) => {
    setStage("build-rpm");
    return releasePlan;
  });
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  runRelease.mockImplementation(async ({ setStage }) => setStage("complete"));
  try {
    await execute(["--wet-run"], { NODEJS_REPOSITORY_URL: "https://nodejs.eliware.org" });
    expect(runRelease).toHaveBeenCalledWith(
      expect.objectContaining({
        plan: releasePlan.plan,
        previousImageDigest: "previous",
        nodeVersion: "26.13.1",
        release: releasePlan.release,
        npmRelease: releasePlan.npmRelease,
        currentBaseDigest: "sha256:base",
        repositoryRoot: path.resolve("/var/eliware/nodejs-repository"),
        root: expect.any(String),
        runNode: runtime.runNode,
        runNodeCapture: runtime.runNodeCapture,
        waitForPublishedRelease: runtime.waitForPublishedRelease,
        saveState: runtime.saveState,
        checkpoint: runtime.checkpoint,
        generateReleaseReport,
        notifyConductor,
      }),
    );
  } finally {
    log.mockRestore();
  }
});
test("reports preflight failures and releases an acquired lock", async () => {
  const runtime = reset();
  hasDiscordWebhook.mockReturnValue(false);
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  try {
    await execute(["--wet-run"], {});
    expect(process.exitCode).toBe(1);
    expect(notifyConductor).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Node.js conductor preflight failed",
        fields: expect.arrayContaining([
          {
            name: "Error",
            value: "DISCORD_WEBHOOK is not configured in the conductor environment",
          },
        ]),
      }),
    );
    expect(runtime.releaseLock).toHaveBeenCalled();
  } finally {
    error.mockRestore();
  }
});
test("ignores repository HTTP URLs and reports lock acquisition errors", async () => {
  const runtime = reset();
  const errorLog = jest.spyOn(console, "error").mockImplementation(() => {});
  const outputLog = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    await execute(["--dry-run"], { NODEJS_REPOSITORY_URL: "http://repo.example.test" });
    expect(notifyConductor).not.toHaveBeenCalled();
    await execute(["--wet-run"], { NODEJS_REPOSITORY_URL: "http://repo.example.test" });
    runtime.acquireLock.mockRejectedValueOnce(new Error("lock unavailable"));
    await execute(["--wet-run"], {});
    expect(notifyConductor).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Node.js conductor preflight failed",
        fields: expect.arrayContaining([{ name: "Error", value: "lock unavailable" }]),
      }),
    );
    expect(runtime.releaseLock).toHaveBeenCalledTimes(2);
  } finally {
    errorLog.mockRestore();
    outputLog.mockRestore();
    process.exitCode = 0;
  }
});
