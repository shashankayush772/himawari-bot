const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} shoots {target}! Bang bang! 🔫💥',
    'PEW PEW! {user} opens fire on {target}! 🔫',
    '{user} pulls out the big guns on {target}! 💥🔫',
    '{user} shot {target}! Game over! 💀🔫',
    'Headshot! {user} got {target}! 🎯🔫',
    '{user} goes full anime and shoots {target}! 🔥🔫',
    'BANG! {user} didn\'t miss {target}! 💢🔫',
    '{user} fires at {target}! No survivors! 💥💀',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('shoot')
        .setDescription('🔫 Shoot someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The target to shoot').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'shoot',
            messages,
            color: 0x2F4F4F,
            hasTarget: true,
        });
    },
};
