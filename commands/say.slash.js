import { ApplicationCommandOptionType } from "discord.js";
import { getConfigCollection } from "../config/db.js";

// Owner-only: post the given text through a webhook.
// The webhook URL is kept in MongoDB (config collection, _id "sayWebhook"),
// never in the code.
const ALLOWED_USER_ID = "428902961847205899";
const ALLOWED_CHANNEL_ID = "1544696293505634366";

export default {
  name: "say",
  description: "Owner only: send a message through the webhook",
  options: [
    {
      name: "text",
      description: "Message to send",
      type: ApplicationCommandOptionType.String,
      required: true,
      max_length: 2000,
    },
  ],

  async execute(interaction) {
    if (
      interaction.user.id !== ALLOWED_USER_ID ||
      interaction.channelId !== ALLOWED_CHANNEL_ID
    ) {
      return interaction.reply({
        content: "⛔ You can't use this command here.",
        ephemeral: true,
      });
    }

    const doc = await getConfigCollection().findOne({ _id: "sayWebhook" });
    if (!doc?.url) {
      return interaction.reply({
        content: "⚠️ Webhook is not configured.",
        ephemeral: true,
      });
    }

    await interaction.deferReply({ ephemeral: true });
    try {
      const res = await fetch(doc.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: interaction.options.getString("text"),
          allowed_mentions: { parse: ["users"] }, // no @everyone / role pings
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      await interaction.editReply("✅ Sent.");
    } catch (err) {
      console.error("say command error:", err);
      await interaction.editReply("❌ Failed to send.");
    }
  },
};
