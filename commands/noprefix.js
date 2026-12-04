const {
    SlashCommandBuilder,
    EmbedBuilder,
    ContainerBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
} = require('discord.js');
const { isBotOwner } = require('../utils/owner');
const {
    addNoPrefixUser,
    removeNoPrefixUser,
    listNoPrefixUsers,
} = require('../utils/noprefix-db');

const COLORS = {
    SUCCESS: 0x22c55e, // #22c55e
    WARNING: 0xf59e0b, // #f59e0b
    DANGER: 0xef4444,  // #ef4444
    PRIMARY: 0x5865f2, // #5865f2
};

const REMOVE_ALIASES = new Set(['remove', 'rm', 'del', 'delete', 'revoke']);

/**
 * Build a clean Components v2 card payload (with EmbedBuilder fallback for older clients/mocks).
 */
function buildCardPayload({ title, body, color, ephemeral = false }) {
    const canUseV2 = Boolean(ContainerBuilder && TextDisplayBuilder && MessageFlags?.IsComponentsV2);

    if (canUseV2) {
        const container = new ContainerBuilder()
            .setAccentColor(color)
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`**${title}**`),
            );

        if (SeparatorBuilder) {
            container.addSeparatorComponents(new SeparatorBuilder());
        }

        container.addTextDisplayComponents(
            new TextDisplayBuilder().setContent(body),
        );

        const flags = ephemeral && MessageFlags.Ephemeral
            ? (MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral)
            : MessageFlags.IsComponentsV2;

        return {
            components: [container],
            flags,
            allowedMentions: { parse: [] },
        };
    }

    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(body)
        .setTimestamp();

    return {
        embeds: [embed],
        ephemeral,
        allowedMentions: { parse: [] },
    };
}

function parseSubcommandAndArg(interaction) {
    if (!interaction.isPrefix) {
        return {
            sub: interaction.options.getSubcommand(),
            slashUser: interaction.options.getUser('user'),
            rawArg: null,
        };
    }

    const args = interaction.rawArgs || [];
    if (args.length === 0) {
        return { sub: 'list', slashUser: null, rawArg: null };
    }

    const token = args[0].toLowerCase();
    if (token === 'list' || token === 'ls') {
        return { sub: 'list', slashUser: null, rawArg: null };
    }
    if (token === 'add' || token === 'grant') {
        return { sub: 'add', slashUser: null, rawArg: args[1] || null };
    }
    if (REMOVE_ALIASES.has(token)) {
        return { sub: 'remove', slashUser: null, rawArg: args[1] || null };
    }

    return { sub: 'invalid', slashUser: null, rawArg: token };
}

async function resolveTargetUser(interaction, slashUser, rawArg) {
    if (slashUser) {
        return { userId: slashUser.id, isBot: Boolean(slashUser.bot) };
    }

    if (!rawArg) {
        return { error: 'Please specify a user (`@mention`, user ID, or `me`).' };
    }

    const normalized = rawArg.trim().toLowerCase();
    if (normalized === 'me' || normalized === 'self') {
        return { userId: interaction.user.id, isBot: Boolean(interaction.user.bot) };
    }

    const mentionMatch = rawArg.trim().match(/^<@!?(\d{17,20})>$/);
    const idMatch = rawArg.trim().match(/^(\d{17,20})$/);
    const targetId = mentionMatch?.[1] || idMatch?.[1];

    if (!targetId) {
        return { error: 'Invalid user. Provide a valid `@mention`, 17–20 digit user ID, or `me`.' };
    }

    if (interaction.client?.user?.id && targetId === interaction.client.user.id) {
        return { userId: targetId, isBot: true };
    }

    if (typeof interaction.client?.users?.fetch === 'function') {
        try {
            const fetched = await interaction.client.users.fetch(targetId);
            if (fetched) {
                return { userId: fetched.id, isBot: Boolean(fetched.bot) };
            }
        } catch (err) {
            if (err?.code === 10013) {
                return { error: `No Discord user found with ID \`${targetId}\`.` };
            }
        }
    }

    const cached = interaction.client?.users?.cache?.get(targetId);
    return { userId: targetId, isBot: Boolean(cached?.bot) };
}

module.exports = {
    aliases: ['nopre'],

    data: new SlashCommandBuilder()
        .setName('noprefix')
        .setDescription('👑 Owner-only: Manage users who can run commands without a prefix')
        .addSubcommand(sub =>
            sub.setName('add')
                .setDescription('Grant No-Prefix access to a user')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('User to grant No-Prefix access').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.setName('remove')
                .setDescription('Revoke No-Prefix access from a user')
                .addUserOption(opt =>
                    opt.setName('user').setDescription('User to revoke No-Prefix access').setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.setName('list')
                .setDescription('List all users with No-Prefix access')
        ),

    async execute(interaction) {
        // Strict owner-only enforcement
        if (!isBotOwner(interaction.client, interaction.user.id)) {
            return interaction.reply(buildCardPayload({
                title: 'Owner Only',
                body: '🔒 Only the bot owner can manage No-Prefix access.',
                color: COLORS.DANGER,
                ephemeral: true,
            }));
        }

        const { sub, slashUser, rawArg } = parseSubcommandAndArg(interaction);

        if (sub === 'invalid') {
            return interaction.reply(buildCardPayload({
                title: 'Invalid Usage',
                body: '⚠️ Use `noprefix add <@user | id | me>`, `noprefix remove <@user | id | me>`, or `noprefix list`.',
                color: COLORS.WARNING,
                ephemeral: true,
            }));
        }

        if (sub === 'list') {
            const users = listNoPrefixUsers();
            if (users.length === 0) {
                return interaction.reply(buildCardPayload({
                    title: '⚡ No-Prefix Users (0)',
                    body: 'No users currently have No-Prefix access.\nUse `noprefix add <@user | id | me>` to grant access.',
                    color: COLORS.PRIMARY,
                }));
            }

            const lines = users.map((u, idx) => {
                const unix = Math.floor(new Date(u.added_at).getTime() / 1000);
                return `**${idx + 1}.** <@${u.user_id}> • added <t:${unix}:R>`;
            });

            return interaction.reply(buildCardPayload({
                title: `⚡ No-Prefix Users (${users.length})`,
                body: lines.join('\n'),
                color: COLORS.PRIMARY,
            }));
        }

        const target = await resolveTargetUser(interaction, slashUser, rawArg);
        if (target.error) {
            return interaction.reply(buildCardPayload({
                title: 'Invalid Target',
                body: `⚠️ ${target.error}`,
                color: COLORS.WARNING,
                ephemeral: true,
            }));
        }

        if (target.isBot) {
            return interaction.reply(buildCardPayload({
                title: 'Bot Account Rejected',
                body: '⚠️ Bot accounts cannot be granted No-Prefix access.',
                color: COLORS.WARNING,
                ephemeral: true,
            }));
        }

        if (sub === 'add') {
            const result = await addNoPrefixUser(target.userId, interaction.user.id);
            if (!result.added) {
                return interaction.reply(buildCardPayload({
                    title: 'Already Granted',
                    body: `⚠️ <@${target.userId}> already has No-Prefix access.`,
                    color: COLORS.WARNING,
                    ephemeral: true,
                }));
            }

            return interaction.reply(buildCardPayload({
                title: 'No-Prefix Granted',
                body: `✅ <@${target.userId}> can now skip the prefix.`,
                color: COLORS.SUCCESS,
            }));
        }

        if (sub === 'remove') {
            const result = await removeNoPrefixUser(target.userId);
            if (!result.removed) {
                return interaction.reply(buildCardPayload({
                    title: 'Not in List',
                    body: `⚠️ <@${target.userId}> does not have No-Prefix access.`,
                    color: COLORS.WARNING,
                    ephemeral: true,
                }));
            }

            return interaction.reply(buildCardPayload({
                title: 'No-Prefix Revoked',
                body: `❌ <@${target.userId}> can no longer skip the prefix.`,
                color: COLORS.DANGER,
            }));
        }
    },

    // Exported for unit testing
    buildCardPayload,
    COLORS,
};
