const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} wraps {target} in the warmest hug ever! 💕',
    '{user} gives {target} a big bear hug! 🧸',
    '{user} hugs {target} tightly and never wants to let go~ 🥰',
    '{user} sneaks up behind {target} and hugs them! 💖',
    '{user} gives {target} a cozy hug! So warm~ ☁️',
    'Aww! {user} is hugging {target}! How cute~ 🌸',
    '{user} pulls {target} into a soft, gentle hug 🫶',
    '{user} ran towards {target} and tackled them with a hug! 💗',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('hug')
        .setDescription('🤗 Send a cute anime hug to someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to hug').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'hug',
            messages,
            color: 0xFF69B4,
            hasTarget: true,
        });
    },
};