import { test } from "@jest/globals";
import embedApi from "../../src/discord/embed.mjs";

const { createConductorEmbed } = embedApi();

test("limits embed fields and includes the release card image", () => {
  const embed = createConductorEmbed(
    {
      title: "Release",
      description: "Complete",
      status: "success",
      fields: Array.from({ length: 30 }, (_, index) => ({ name: `${index}`, value: "ok" })),
      cardUrl: "https://example.test/card.png",
    },
    "2026-11-19T00:00:00.000Z",
  );

  expect(embed.fields).toHaveLength(25);
  expect(embed.image).toEqual({ url: "https://example.test/card.png" });
  expect(embed.timestamp).toBe("2026-11-19T00:00:00.000Z");
});

test("bounds embed content and falls back for an unknown status", () => {
  const embed = createConductorEmbed({
    title: "t".repeat(300),
    description: "d".repeat(4200),
    status: "unknown",
    fields: [{ name: "n".repeat(300), value: "", inline: false }],
  });

  expect(embed.title).toHaveLength(256);
  expect(embed.description).toHaveLength(4096);
  expect(embed.color).toBe(0x3498db);
  expect(embed.fields).toEqual([{ name: "n".repeat(256), value: "—", inline: false }]);
  expect(embed.image).toBeUndefined();
  expect(embed.timestamp).toEqual(expect.any(String));
});
