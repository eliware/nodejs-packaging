import filterSecretCandidates from "./filter.mjs";
import isSecretValue from "./classify.mjs";
import collectWebhookSecretValues from "./webhook.mjs";

export default function collectSecretValues(env) {
  const secrets = filterSecretCandidates(env).filter(([name, value]) => isSecretValue(name, value));
  return collectWebhookSecretValues(secrets);
}
