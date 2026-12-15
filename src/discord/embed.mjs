const colors = { success: 0x2ecc71, failure: 0xe74c3c, warning: 0xf5c451, info: 0x3498db };

function createConductorEmbed(
  { title, description, status = "info", fields = [], cardUrl = "" },
  timestamp = new Date().toISOString(),
) {
  const embed = {
    title: String(title).slice(0, 256),
    description: String(description).slice(0, 4096),
    color: colors[status] || colors.info,
    fields: fields.slice(0, 25).map((field) => ({
      name: String(field.name).slice(0, 256),
      value: String(field.value || "—").slice(0, 1024),
      inline: field.inline !== false,
    })),
    author: { name: "Eliware Node.js Release Conductor" },
    footer: { text: "Certified Node.js 26 release · nodejs.eliware.org" },
    timestamp,
  };
  if (cardUrl) embed.image = { url: cardUrl };
  return embed;
}

export default function embedApi() {
  return { createConductorEmbed };
}
