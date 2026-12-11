import fs from "fs";
import path from "path";

const commands = {};
const commandsPath = path.resolve("commands");

for (const file of fs.readdirSync(commandsPath)) {
  // Only load slash-command files
  if (!file.endsWith(".slash.js")) continue;

  const cmd = (await import(`../commands/${file}`)).default;

  // Validate structure
  if (!cmd || !cmd.name || !cmd.description || !cmd.execute) {
    console.warn(`⚠️ Invalid slash command skipped: ${file}`);
    continue;
  }

  commands[cmd.name] = cmd;
}

// Register (create or update) every loaded slash command with Discord.
// Uses create() per command, so commands registered elsewhere are left alone.
// integrationTypes [0, 1] = usable when the bot is in a server AND when a user
// adds the app to "my apps"; contexts [0, 1, 2] = servers, bot DMs, other DMs.
export async function registerSlashCommands(client) {
  for (const cmd of Object.values(commands)) {
    try {
      await client.application.commands.create({
        name: cmd.name,
        description: cmd.description,
        options: cmd.options || [],
        integrationTypes: cmd.integrationTypes || [0, 1],
        contexts: cmd.contexts || [0, 1, 2],
      });
      console.log(`✅ Slash command registered: /${cmd.name}`);
    } catch (err) {
      console.error(`Slash command register failed: /${cmd.name}`, err);
    }
  }
}

export async function handleInteractionCreate(interaction) {
  if (interaction.isAutocomplete()) {
    const command = commands[interaction.commandName];
    if (command?.autocomplete) {
      try {
        await command.autocomplete(interaction);
      } catch (err) {
        console.error("Autocomplete Error:", err);
      }
    }
    return;
  }

  if (interaction.isButton()) {
    if (interaction.customId === "delete_message") {
      try {
        await interaction.message.delete();
        await interaction.reply({
          content: "🗑️ Message deleted!",
          ephemeral: true,
        });
      } catch (err) {
        console.error("Error deleting message:", err);
      }
    }
    return;
  }

  if (!interaction.isChatInputCommand()) return;

  const command = commands[interaction.commandName];
  if (!command) return;

  try {
    await command.execute(interaction);
  } catch (err) {
    console.error("Slash Command Error:", err);
  }
}
