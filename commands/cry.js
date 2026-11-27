const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '**{user}** is crying... someone comfort them! 😢',
    '**{user}** can\'t hold back the tears... 😭',
    'Why is **{user}** crying?! Who made them sad?! 💔',
    '**{user}** is having a meltdown... 😢💧',
    'Tissues needed! **{user}** won\'t stop crying! 🥺',
    '**{user}** is sobbing uncontrollably... 😭💔',
    'Someone hug **{user}**! They\'re crying! 😢🫂',
    '**{user}** cries a river of tears... 🌊😭',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cry')
        .setDescription('😢 Show that you\'re crying!'),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'cry',
            messages,
            color: 0x5DADE2,
            hasTarget: false,
        });
    },
};
