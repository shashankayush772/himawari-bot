const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} waves at {target}! Hello~ 👋✨',
    '{user} waves excitedly at {target}! Over here! 🙋',
    'Hey! {user} is waving at {target}! 👋💕',
    '{user} gives {target} a big cheerful wave! 🌟',
    '{user} spots {target} and waves happily! 👋🎉',
    '{user} waves goodbye to {target}... see you later! 👋😢',
    'Hiii~! {user} waves at {target} from far away! 📣👋',
    '{user} can\'t stop waving at {target}! 👋👋👋',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('wave')
        .setDescription('👋 Wave at someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to wave at').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'wave',
            messages,
            color: 0x87CEEB,
            hasTarget: true,
        });
    },
};
