const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is so happy right now! 🎉',
    'Yay! **{user}** is celebrating! 🥳✨',
    '**{user}** is bursting with happiness! 💖🎊',
    'Nothing can bring **{user}** down today! 🌟',
    '**{user}** is on cloud nine! ☁️💕',
    'Pure joy! **{user}** is the happiest person alive! 🥰',
    '**{user}** is vibing and feeling amazing! ✨🔥',
    '**{user}** can\'t contain their happiness! 🎉💗',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('happy')
        .setDescription('🥳 Show that you\'re happy!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'happy',
            messages,
            color: 0x00FF7F,
            hasTarget: false,
        });
    },
};
