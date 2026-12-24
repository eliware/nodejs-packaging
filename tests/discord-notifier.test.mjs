import { jest, test } from "@jest/globals";
const sendMessage = jest.fn();
const log = { warn: jest.fn() };
jest.unstable_mockModule("@eliware/common", () => ({ log }));
jest.unstable_mockModule("@eliware/discord-webhook", () => ({ sendMessage }));
const { default: sourceModule } = await import("../src/discord-notifier.mjs");
const { notifyConductor } = sourceModule();

test("skips delivery when no webhook is configured", async () => {
  const sent = [];
  const result = await notifyConductor(
    { title: "Release", description: "Complete" },
    { env: {}, sendMessage: async (message) => sent.push(message) },
  );

  expect(result).toBe(false);
  expect(sent).toEqual([]);
  await expect(notifyConductor({ title: "Release", description: "Complete" })).resolves.toBe(false);
});

test("sends an embed and returns true after a successful webhook response", async () => {
  const sent = [];
  await expect(
    notifyConductor(
      { title: "Release", description: "Complete" },
      {
        env: { CONDUCTOR_DISCORD_WEBHOOK: "https://example.test/hook" },
        now: () => "2026-11-19T00:00:00.000Z",
        sendMessage: async (message) => {
          sent.push(message);
          return { ok: true };
        },
      },
    ),
  ).resolves.toBe(true);
  expect(sent[0]).toMatchObject({
    url: "https://example.test/hook",
    body: { embeds: [{ timestamp: "2026-11-19T00:00:00.000Z" }] },
  });
});

test("logs webhook delivery failures and returns false", async () => {
  const warnings = [];
  const log = { warn: (message) => warnings.push(message) };
  await expect(
    notifyConductor(
      { title: "Release", description: "Complete" },
      {
        env: { DISCORD_WEBHOOK: "https://example.test/hook" },
        sendMessage: async () => ({ ok: false, status: 503 }),
        log,
      },
    ),
  ).resolves.toBe(false);
  await notifyConductor(
    { title: "Release", description: "Complete" },
    {
      env: { DISCORD_WEBHOOK: "https://example.test/hook" },
      sendMessage: async () => {
        throw new Error("offline");
      },
      log,
    },
  );
  expect(warnings).toEqual([
    "[conductor] Discord notification failed",
    "[conductor] Discord notification failed",
  ]);
});

test("sends one copy to each distinct URL with the same event timestamp", async () => {
  const urls = ["https://example.test/one", "https://example.test/two"];
  const sendMessage = jest.fn().mockResolvedValue({ ok: true });
  await expect(
    notifyConductor(
      { title: "Release", description: "Complete" },
      {
        env: {
          CONDUCTOR_DISCORD_WEBHOOK: `${urls[0]}, , ${urls[1]}, ${urls[0]} `,
          DISCORD_WEBHOOK: "https://example.test/fallback",
        },
        now: () => "2026-12-24T15:00:00.000Z",
        sendMessage,
      },
    ),
  ).resolves.toBe(true);
  expect(sendMessage).toHaveBeenCalledTimes(2);
  expect(sendMessage.mock.calls.map(([message]) => message.url)).toEqual(urls);
  expect(sendMessage.mock.calls.map(([message]) => message.body.embeds[0].timestamp)).toEqual([
    "2026-12-24T15:00:00.000Z",
    "2026-12-24T15:00:00.000Z",
  ]);
});

test("tries every destination after a failure and hides webhook URLs from errors", async () => {
  const first = "https://example.test/first-secret";
  const second = "https://example.test/second-secret";
  const warnings = [];
  const sendMessage = jest
    .fn()
    .mockRejectedValueOnce(new Error(`request failed for ${first}`))
    .mockResolvedValueOnce({ ok: true });
  await expect(
    notifyConductor(
      { title: "Release", description: "Complete" },
      {
        env: { DISCORD_WEBHOOK: `${first}, ${second}` },
        sendMessage,
        log: { warn: (message) => warnings.push(message) },
      },
    ),
  ).resolves.toBe(false);
  expect(sendMessage).toHaveBeenCalledTimes(2);
  expect(warnings).toEqual(["[conductor] Discord notification failed"]);
  expect(warnings.join(" ")).not.toContain(first);
  expect(warnings.join(" ")).not.toContain(second);
});

test("reports a sender response without success", async () => {
  const warn = jest.spyOn(log, "warn").mockImplementation(() => {});
  try {
    await expect(
      notifyConductor(
        { title: "Release", description: "Complete" },
        {
          env: { DISCORD_WEBHOOK: "https://example.test/hook" },
          sendMessage: async () => undefined,
        },
      ),
    ).resolves.toBe(false);
    expect(warn).toHaveBeenCalledWith("[conductor] Discord notification failed");
  } finally {
    warn.mockRestore();
  }
});

test("uses the default webhook sender and logger dependencies", async () => {
  const previous = process.env.CONDUCTOR_DISCORD_WEBHOOK;
  process.env.CONDUCTOR_DISCORD_WEBHOOK = "https://example.test/default";
  sendMessage
    .mockResolvedValueOnce({ ok: true })
    .mockRejectedValueOnce(new Error("default offline"));
  try {
    await expect(notifyConductor({ title: "Release", description: "Complete" })).resolves.toBe(
      true,
    );
    await expect(notifyConductor({ title: "Release", description: "Complete" })).resolves.toBe(
      false,
    );
    expect(sendMessage).toHaveBeenCalledTimes(2);
    expect(log.warn).toHaveBeenCalledWith("[conductor] Discord notification failed");
  } finally {
    if (previous === undefined) delete process.env.CONDUCTOR_DISCORD_WEBHOOK;
    else process.env.CONDUCTOR_DISCORD_WEBHOOK = previous;
  }
});
