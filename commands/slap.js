const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} slaps {target} across the face! 💢',
    'SLAP! {user} just smacked {target}! 👋💥',
    '{user} gives {target} a reality check slap! 😤',
    '{user} slaps some sense into {target}! 💢🔥',
    'Ouch! {user} slapped {target} so hard! 👋💀',
    '{user} winds up and slaps {target}! WHACK! 💥',
    '{user} anime-slaps {target} into next week! 🌀',
    'The slap heard around the world! {user} vs {target}! 👋🔥',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('slap')
        .setDescription('👋 Slap someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to slap').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'slap',
            messages,
            color: 0xFF4500,
            hasTarget: true,
        });
    },
};
