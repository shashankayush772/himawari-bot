const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} cuddles up with {target}~ So cozy! 🧸',
    '{user} wraps a blanket around {target} and cuddles! ☁️',
    'Aww~ {user} and {target} are cuddling together! 💕',
    '{user} snuggles up close to {target}! How warm~ 🥰',
    '{user} pulls {target} into the coziest cuddle ever! 💗',
    'Cuddle time! {user} and {target} are inseparable~ 🫶',
    '{user} holds {target} close and never lets go~ 💖',
    '{user} gives {target} the fluffiest cuddle! 🌸',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('cuddle')
        .setDescription('🧸 Cuddle with someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to cuddle').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'cuddle',
            messages,
            color: 0xE8A0BF,
            hasTarget: true,
        });
    },
};
