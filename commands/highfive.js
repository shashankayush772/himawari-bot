const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} high fives {target}! ✋🔥',
    'SLAP! {user} and {target} share an epic high five! 💥',
    '{user} gives {target} the hardest high five ever! ✋💢',
    'Nice one! {user} and {target} high five! 🙌',
    '{user} jumps up for a high five with {target}! ✨',
    'The most legendary high five! {user} 🤝 {target}! 🔥',
    '{user} and {target} connect for a perfect high five! ✋💫',
    'Up top! {user} and {target} nail the high five! 🎉',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('highfive')
        .setDescription('✋ High five someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to high five').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'highfive',
            messages,
            color: 0xFFD700,
            hasTarget: true,
        });
    },
};
