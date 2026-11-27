const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} bites {target}! Nom nom~ 🦷',
    'Chomp! {user} just bit {target}! 😬',
    '{user} playfully bites {target}\'s arm! Ouch~ 🐾',
    'Nom nom! {user} can\'t stop biting {target}! 🦷💕',
    '{user} takes a big bite out of {target}! Tasty~ 😋',
    '{user} nibbles on {target}~ How cute! 🌸',
    'Watch out! {user} is biting {target}! 🐺',
    '{user} gives {target} a vampire bite! 🧛',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('bite')
        .setDescription('🦷 Bite someone playfully!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to bite').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'bite',
            messages,
            color: 0xDC143C,
            hasTarget: true,
        });
    },
};
