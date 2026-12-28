import escapeHtml from "./html/escape.mjs";
import renderDetailsRows from "./html/rows.mjs";
import releaseCardStyles from "./html/styles.mjs";

export default function renderReleaseCardHtml({
  logoData,
  status,
  statusColor,
  details,
  runId,
  reason,
  changed,
}) {
  const rows = renderDetailsRows(details);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${releaseCardStyles(escapeHtml(statusColor))}</style></head><body><main class="card"><div class="stamp">${escapeHtml(status)}</div><div class="brand"><img src="${logoData}" alt="eliware"><div><div class="eyebrow">eliware · Release Conductor</div><div style="font-size:20px;font-weight:700">Node.js 26 packaging</div></div></div><h1>Verified release pipeline</h1><div class="subtitle">Run ${escapeHtml(runId)} · ${escapeHtml(reason)}</div><div class="stats"><div class="stat"><strong>CentOS Stream 10</strong><span>x86_64 · EPEL RPM</span></div><div class="stat"><strong>${changed ? "Published" : "Current"}</strong><span>GHCR runtime image</span></div><div class="stat"><strong>Validated</strong><span>signatures · smoke checks</span></div></div><section class="rows">${rows}</section><div class="footer"><span>nodejs.eliware.org</span><span>Official Node.js binaries · signed artifacts</span></div></main></body></html>`;
}
