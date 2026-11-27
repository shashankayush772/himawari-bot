const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} winks at {target}! How charming~ 😉✨',
    '{user} gives {target} a flirty little wink~ 💫',
    '{user} sends a playful wink to {target}! 😏💕',
    'Did {user} just wink at {target}?! How smooth~ 🌟',
    '{user} catches {target}\'s eye and winks! 💖',
    '{user} throws a cute wink at {target}! Kawaii~ 🌸',
    '{user} winks at {target} from across the room! 💝',
    'Ooh~ {user} is being flirty and winking at {target}! 😘',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wink')
        .setDescription('😉 Send a cute anime wink to someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to wink at').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'wink',
            messages,
            color: 0x9B59B6,
            hasTarget: true,
        });
    },
};