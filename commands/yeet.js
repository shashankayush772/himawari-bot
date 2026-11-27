const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} yeets {target} into the sun! ☀️💨',
    'YEET! {user} throws {target} across the room! 💨💥',
    '{user} grabs {target} and YEETS them! 🏋️💨',
    'Goodbye! {user} just yeeted {target} into orbit! 🚀',
    '{user} yeeted {target} so hard they disappeared! 💀💨',
    'Full power YEET! {user} launches {target}! 🔥💨',
    '{user} picks up {target} and throws them! YEEEET! 🌪️',
    '{user} yeeted {target} into another dimension! 🌀',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('yeet')
        .setDescription('💨 YEET someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to yeet').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'yeet',
            messages,
            color: 0x00FF00,
            hasTarget: true,
        });
    },
};
