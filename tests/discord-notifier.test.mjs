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
    "[conductor] Discord notification failed: Discord returned HTTP 503",
    "[conductor] Discord notification failed: offline",
  ]);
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
    expect(log.warn).toHaveBeenCalledWith(
      "[conductor] Discord notification failed: default offline",
    );
  } finally {
    if (previous === undefined) delete process.env.CONDUCTOR_DISCORD_WEBHOOK;
    else process.env.CONDUCTOR_DISCORD_WEBHOOK = previous;
  }
});
