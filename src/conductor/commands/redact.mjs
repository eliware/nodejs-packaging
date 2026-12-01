import { redactText } from "@eliware/common";
import collectSecretValues from "./secret-values/collect.mjs";

export default function redactCommandOutput(text, env = process.env) {
  const secrets = collectSecretValues(env);
  return redactText(text, { secrets, maxOutputLength: Number.MAX_SAFE_INTEGER });
}
