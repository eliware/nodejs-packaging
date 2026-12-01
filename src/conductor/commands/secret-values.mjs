import { defaultPolicy, redactValue } from "@eliware/common";
import createSecretAliases from "./secret-values/aliases.mjs";
import filterSecretCandidates from "./secret-values/filter.mjs";

export default function findSecretValues(env) {
  return filterSecretCandidates(env).flatMap(([name, value]) => {
    const values = Object.fromEntries(createSecretAliases(name).map((alias) => [alias, value]));
    return Object.values(redactValue(values)).includes(defaultPolicy.marker) ? [value] : [];
  });
}
