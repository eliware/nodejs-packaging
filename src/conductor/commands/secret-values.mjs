import filterSecretCandidates from "./secret-values/filter.mjs";
import isSecretValue from "./secret-values/classify.mjs";

export default function findSecretValues(env) {
  return filterSecretCandidates(env)
    .filter(([name, value]) => isSecretValue(name, value))
    .map(([, value]) => value);
}
