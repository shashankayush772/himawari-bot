const { SlashCommandBuilder } = require('discord.js');
const { executeGifCommand } = require('../utils/gif-fetcher');

const messages = [
    '{user} pokes {target}! Hey, pay attention! 👉',
    'Poke poke! {user} won\'t stop poking {target}! 😆',
    '{user} gives {target} a sneaky poke~ 👀',
    '{user} keeps poking {target} until they respond! 👉💢',
    'Boop! {user} pokes {target} on the cheek! 😏',
    '{user} is annoying {target} with endless pokes! 👉👉',
    '{user} pokes {target}... are you alive?? 🤔',
    '*poke poke* {user} can\'t resist poking {target}! 💫',
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('poke')
        .setDescription('👉 Poke someone!')
        .addUserOption(opt =>
            opt.setName('user').setDescription('The person to poke').setRequired(true)
        ),

    async execute(interaction) {
        await executeGifCommand(interaction, {
            action: 'poke',
            messages,
            color: 0xFFA07A,
            hasTarget: true,
        });
    },
};
