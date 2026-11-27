const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is blushing so hard right now! 😳',
    'Aww~ **{user}** turned bright red! 🥺',
    '**{user}** can\'t hide their blush! 😳💗',
    'Why is **{user}** blushing?! What happened?! 👀',
    '**{user}** is embarrassed and blushing! 😳✨',
    'So cute! **{user}** is all flustered! 🌸',
    '**{user}**\'s face is as red as a tomato! 🍅',
    'B-Baka! **{user}** is blushing like crazy! 😳💕',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('blush')
        .setDescription('😳 Show that you\'re blushing!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'blush',
            messages,
            color: 0xFF69B4,
            hasTarget: false,
        });
    },
};
