const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} calls {target} a BAKA! 😤',
    'B-Baka! {user} thinks {target} is an idiot! 💢',
    '{user} screams "BAKA!" at {target}! 😡',
    'It\'s not like {user} likes {target} or anything... BAKA! 😤💕',
    '{user} can\'t believe how dumb {target} is... Baka! 🤦',
    'BAKA BAKA BAKA! {user} is done with {target}! 💢💢',
    '{user} blushes and calls {target} a baka! 😳💢',
    '{user} hits {target} with the ultimate "BAKA!" 🔥',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('baka')
        .setDescription('😤 Call someone a baka!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The baka').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'baka',
            messages,
            color: 0xFF6347,
            hasTarget: true,
        });
    },
};
