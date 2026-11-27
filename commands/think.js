const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is thinking really hard... 🤔',
    'Hmm... **{user}** is deep in thought! 💭',
    '**{user}** is pondering the meaning of life... 🤔✨',
    'What is **{user}** thinking about? 💭🧠',
    '**{user}** activates big brain mode! 🧠🔥',
    '**{user}** thinks... and thinks... and thinks... 🤔💫',
    'The gears in **{user}**\'s head are turning! ⚙️💭',
    '**{user}** is having a galaxy brain moment! 🌌🧠',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('think')
        .setDescription('🤔 Show that you\'re thinking!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'think',
            messages,
            color: 0x9370DB,
            hasTarget: false,
        });
    },
};
