export default function hasRepositoryChanges(statusOutput) {
  return Boolean(statusOutput.trim());
}
