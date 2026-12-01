import { defaultPolicy, redactValue } from "@eliware/common";
import createSecretAliases from "./name-aliases.mjs";

export default function isSecretValue(name, value) {
  const values = Object.fromEntries(createSecretAliases(name).map((alias) => [alias, value]));
  return Object.values(redactValue(values)).includes(defaultPolicy.marker);
}
