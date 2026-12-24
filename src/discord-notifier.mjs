import { log } from "@eliware/common";
import { sendMessage } from "@eliware/discord-webhook";
import embedApi from "./discord/embed.mjs";
import webhookApi from "./discord/webhook.mjs";

const { createConductorEmbed } = embedApi();
const { getWebhookUrls, hasDiscordWebhook } = webhookApi();

async function notifyConductor(options, dependencies = {}) {
  const webhookUrls = getWebhookUrls(dependencies.env);
  if (webhookUrls.length === 0) return false;
  const timestamp = dependencies.now?.() || new Date().toISOString();
  const embed = createConductorEmbed(options, timestamp);
  const send = dependencies.sendMessage || sendMessage;
  const logger = dependencies.log || log;
  const results = await Promise.all(
    webhookUrls.map(async (url) => {
      try {
        const response = await send({
          url,
          timeoutMs: 10_000,
          body: { username: "Node.js Conductor", embeds: [{ ...embed }] },
        });
        if (!response?.ok) throw new Error();
        return true;
      } catch {
        logger.warn("[conductor] Discord notification failed");
        return false;
      }
    }),
  );
  return results.every(Boolean);
}

export default function moduleApi() {
  return { getWebhookUrls, hasDiscordWebhook, createConductorEmbed, notifyConductor };
}
