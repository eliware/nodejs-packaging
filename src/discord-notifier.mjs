import { log } from "@eliware/common";
import { sendMessage } from "@eliware/discord-webhook";
import embedApi from "./discord/embed.mjs";
import webhookApi from "./discord/webhook.mjs";

const { createConductorEmbed } = embedApi();
const { getWebhookUrl, hasDiscordWebhook } = webhookApi();

async function notifyConductor(options, dependencies = {}) {
  const webhookUrl = getWebhookUrl(dependencies.env);
  if (!webhookUrl) return false;
  const embed = createConductorEmbed(options, dependencies.now?.() || new Date().toISOString());
  try {
    const response = await (dependencies.sendMessage || sendMessage)({
      url: webhookUrl,
      timeoutMs: 10_000,
      body: { username: "Node.js Conductor", embeds: [embed] },
    });
    if (!response.ok) throw new Error(`Discord returned HTTP ${response.status}`);
    return true;
  } catch (error) {
    (dependencies.log || log).warn(`[conductor] Discord notification failed: ${error.message}`);
    return false;
  }
}

export default function moduleApi() {
  return { getWebhookUrl, hasDiscordWebhook, createConductorEmbed, notifyConductor };
}
