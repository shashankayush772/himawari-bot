const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} stares at {target} menacingly... 👁️',
    '{user} won\'t stop staring at {target}... creepy~ 😐',
    '{user} gives {target} the death stare! 💀👁️',
    '{user} is intensely staring at {target}... what did they do? 🤨',
    '{user} locks eyes with {target}... intimidating~ 👁️🔥',
    'The way {user} is staring at {target}... scary! 😱',
    '{user} stares deep into {target}\'s soul! 👁️✨',
    '{user} won\'t look away from {target}... 👀💢',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stare')
        .setDescription('👁️ Stare at someone menacingly!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to stare at').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'stare',
            messages,
            color: 0x4B0082,
            hasTarget: true,
        });
    },
};
