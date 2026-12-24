import filterSecretCandidates from "./filter.mjs";
import isSecretValue from "./classify.mjs";
import expandWebhookSecret from "./webhook.mjs";

export default function collectSecretValues(env) {
  return filterSecretCandidates(env)
    .filter(([name, value]) => isSecretValue(name, value))
    .flatMap(([name, value]) => expandWebhookSecret(name, value));
}
