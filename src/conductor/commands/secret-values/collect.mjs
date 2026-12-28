import collectClassifiedSecretEntries from "./classified.mjs";
import collectWebhookSecretValues from "./webhook.mjs";

export default function collectSecretValues(env) {
  return collectWebhookSecretValues(collectClassifiedSecretEntries(env));
}
