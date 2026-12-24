import filterSecretCandidates from "./filter.mjs";
import isSecretValue from "./classify.mjs";

export default function collectSecretValues(env) {
  return filterSecretCandidates(env)
    .filter(([name, value]) => isSecretValue(name, value))
    .flatMap(([name, value]) =>
      /(?:^|_)DISCORD_WEBHOOK$/u.test(name)
        ? value
            .split(",")
            .map((entry) => entry.trim())
            .filter(Boolean)
        : [value],
    );
}
