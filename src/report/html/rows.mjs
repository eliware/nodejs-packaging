import escapeHtml from "./escape.mjs";

export default function renderDetailsRows(details) {
  return details
    .map(
      ([label, value]) =>
        `<div class="row"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`,
    )
    .join("");
}
