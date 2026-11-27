const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} gives {target} a sweet kiss! 💋✨',
    '{user} leans in and kisses {target} softly~ 💕',
    '{user} surprises {target} with a kiss on the cheek! 😘',
    'Kyaa~! {user} just kissed {target}! 💖',
    '{user} steals a kiss from {target}! How bold~ 🌹',
    '{user} kisses {target} gently... everyone is blushing! 🥺',
    '{user} plants a little kiss on {target}\'s forehead~ 💗',
    'Mwah! {user} sends {target} the cutest kiss ever! 💝',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kiss')
        .setDescription('💋 Send a cute anime kiss to someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to kiss').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'kiss',
            messages,
            color: 0xFF1493,
            hasTarget: true,
        });
    },
};