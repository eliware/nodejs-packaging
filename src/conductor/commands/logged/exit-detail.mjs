export default function formatExitDetail(code, stdout, stderr) {
  const detail = [stdout, stderr].filter(Boolean).join("\n");
  return code === 0 ? "" : `: ${detail}`;
}
