export default function filterSecretCandidates(env) {
  return Object.entries(env).filter(([, value]) => typeof value === "string" && value.length >= 6);
}
