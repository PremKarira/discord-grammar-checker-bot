import fs from "fs";
import path from "path";
import { ApplicationCommandOptionType, EmbedBuilder } from "discord.js";

// One entry per GTA V region: { name, codes, url, x, y }.
// url is the pre-rendered image (region shaded on the map), hosted on imgbb.
const regions = JSON.parse(
  fs.readFileSync(path.resolve("data/gtaRegions.json"), "utf8"),
);
const byName = new Map(regions.map((r) => [r.name.toLowerCase(), r]));

function findRegion(input) {
  const q = (input || "").trim().toLowerCase();
  return (
    byName.get(q) ||
    regions.find((r) => r.codes.some((c) => c.toLowerCase() === q))
  );
}

export default {
  name: "region",
  description: "Show a GTA V region highlighted on the map",
  options: [
    {
      name: "name",
      description: "Region to show (start typing to search)",
      type: ApplicationCommandOptionType.String,
      required: true,
      autocomplete: true,
    },
  ],

  async autocomplete(interaction) {
    const q = interaction.options.getFocused().trim().toLowerCase();
    const matches = regions
      .filter(
        (r) =>
          !q ||
          r.name.toLowerCase().includes(q) ||
          r.codes.some((c) => c.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        // names that start with the query first
        const as = a.name.toLowerCase().startsWith(q) ? 0 : 1;
        const bs = b.name.toLowerCase().startsWith(q) ? 0 : 1;
        return as - bs || a.name.localeCompare(b.name);
      })
      .slice(0, 25) // Discord limit
      .map((r) => ({ name: r.name, value: r.name }));
    await interaction.respond(matches).catch(() => {});
  },

  async execute(interaction) {
    const region = findRegion(interaction.options.getString("name"));
    if (!region) {
      return interaction.reply({
        content: "❌ Unknown region. Pick one from the list while typing.",
        ephemeral: true,
      });
    }

    const embed = new EmbedBuilder()
      .setTitle(`📍 ${region.name}`)
      .setColor(0xe62020)
      .setImage(region.url)
      .setFooter({ text: `Zone code: ${region.codes.join(" / ")}` });

    if (!region.codes.includes("ISHEISTZONE")) {
      embed.setURL(`https://gtahash.com/map?x=${region.x}&y=${region.y}&z=0`);
      embed.setDescription("Click the title to open it on the GTAHash map.");
    }

    await interaction.reply({ embeds: [embed] });
  },
};
