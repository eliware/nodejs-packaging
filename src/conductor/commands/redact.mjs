import { redactText } from "@eliware/common";
import filterSecretCandidates from "./secret-values/filter.mjs";
import isSecretValue from "./secret-values/classify.mjs";

export default function redactCommandOutput(text, env = process.env) {
  const secrets = filterSecretCandidates(env)
    .filter(([name, value]) => isSecretValue(name, value))
    .map(([, value]) => value);
  return redactText(text, { secrets, maxOutputLength: Number.MAX_SAFE_INTEGER });
}
