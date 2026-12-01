import filterSecretCandidates from "./filter.mjs";
import isSecretValue from "./classify.mjs";

export default function collectSecretValues(env) {
  return filterSecretCandidates(env)
    .filter(([name, value]) => isSecretValue(name, value))
    .map(([, value]) => value);
}
