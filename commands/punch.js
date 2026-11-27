const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} punches {target} right in the face! 👊💥',
    'WHAM! {user} lands a punch on {target}! 💢',
    '{user} gives {target} a playful punch! Ouch~ 😤',
    'POW! {user} just punched {target}! That\'s gotta hurt! 🥊',
    '{user} goes full anime mode and punches {target}! 💫',
    '{user} unleashes their fury on {target}! Take that! 👊🔥',
    'K.O.! {user} knocked out {target} with one punch! 💀',
    '{user} couldn\'t hold back and punched {target}! 😡💢',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('punch')
        .setDescription('👊 Punch someone with a cute anime GIF!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to punch').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'punch',
            messages,
            color: 0xE74C3C,
            hasTarget: true,
        });
    },
};