const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} pats {target} on the head~ 🥺',
    '{user} gives {target} gentle head pats! 💕',
    'Pat pat~ {user} is petting {target}! So cute~ 🌸',
    '{user} softly pats {target}\'s head... there there~ ☁️',
    'Good job! {user} rewards {target} with head pats! ✨',
    '{user} can\'t stop patting {target}! Too adorable~ 💗',
    '{user} reaches over and pats {target} lovingly~ 🫶',
    'Aww~ {user} is giving {target} the best head pats! 🥰',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('pat')
        .setDescription('🥺 Pat someone on the head!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to pat').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'pat',
            messages,
            color: 0xFFB7C5,
            hasTarget: true,
        });
    },
};
