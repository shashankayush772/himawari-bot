const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is smiling brightly! 😊✨',
    'Look at that smile! **{user}** is happy~ 🌸',
    '**{user}** can\'t stop smiling! 😄💕',
    'That smile from **{user}** is contagious! 😊🔥',
    '**{user}** is beaming with joy! ☀️',
    'Protect **{user}**\'s smile at all costs! 🥺💗',
    '**{user}** flashes the cutest smile! 😊🌟',
    '**{user}** smiles and the whole room lights up! ✨',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('smile')
        .setDescription('😊 Show a happy smile!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'smile',
            messages,
            color: 0xFFD700,
            hasTarget: false,
        });
    },
};
