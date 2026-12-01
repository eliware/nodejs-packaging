import { redactText } from "@eliware/common";
import findSecretValues from "./secrets.mjs";

export default function redactCommandOutput(text, env = process.env) {
  const secrets = findSecretValues(env);
  return redactText(text, { secrets, maxOutputLength: Number.MAX_SAFE_INTEGER });
}
