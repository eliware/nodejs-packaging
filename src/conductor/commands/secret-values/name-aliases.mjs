export default function createSecretAliases(name) {
  return [...new Set([name, name.replace(/[^a-z0-9]/gi, ""), name.split(/[_-]/).at(-1)])];
}
