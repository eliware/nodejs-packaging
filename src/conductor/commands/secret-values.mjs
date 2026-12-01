import { defaultPolicy, redactValue } from "@eliware/common";
import createSecretAliases from "./secret-values/aliases.mjs";

export default function findSecretValues(env) {
  return Object.entries(env).flatMap(([name, value]) => {
    if (typeof value !== "string" || value.length < 6) return [];
    const values = Object.fromEntries(createSecretAliases(name).map((alias) => [alias, value]));
    return Object.values(redactValue(values)).includes(defaultPolicy.marker) ? [value] : [];
  });
}
