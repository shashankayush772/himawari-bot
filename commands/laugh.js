const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is laughing their head off! 😂',
    'LMAOOO **{user}** can\'t stop laughing! 🤣',
    '**{user}** is dying of laughter! 😂💀',
    'Hahahaha! **{user}** finds this hilarious! 🤣✨',
    '**{user}** is rolling on the floor laughing! 🤣🔥',
    'Someone said something funny and **{user}** lost it! 😂',
    '**{user}** is wheezing from laughter! 💨😂',
    '**{user}** laughed so hard they cried! 😂😭',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('laugh')
        .setDescription('😂 Show that you\'re laughing!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'laugh',
            messages,
            color: 0xFFA500,
            hasTarget: false,
        });
    },
};
