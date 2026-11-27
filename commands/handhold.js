const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} holds {target}\'s hand~ 🤝💕',
    '{user} gently takes {target}\'s hand! How romantic~ 💗',
    '{user} and {target} are holding hands! Kawaii~ 🌸',
    '{user} reaches out and holds {target}\'s hand tightly~ 🫶',
    'So cute! {user} won\'t let go of {target}\'s hand! 💖',
    '{user} intertwines fingers with {target}~ 💕',
    '{user} nervously grabs {target}\'s hand... 😳💗',
    'Hand holding?! {user} and {target} are too wholesome! ✨',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('handhold')
        .setDescription('🤝 Hold someone\'s hand!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to hold hands with').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'handhold',
            messages,
            color: 0xFFB6C1,
            hasTarget: true,
        });
    },
};
