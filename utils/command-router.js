const { hasNoPrefix } = require('./noprefix-db');
const { isBotOwner } = require('./owner');

/**
 * Resolve a command by primary name or registered alias.
 */
function resolveCommand(client, nameOrAlias) {
    if (!nameOrAlias || !client?.commands) return null;
    const key = nameOrAlias.toLowerCase();
    return client.commands.get(key) || client.aliases?.get(key) || null;
}

/**
 * Parse a message into { trigger: 'prefix' | 'mention' | 'noprefix', commandName, args }.
 */
function parseCommandMessage(content, { prefix, botId }) {
    if (!content || typeof content !== 'string') return null;

    // 1. Standard prefix: <prefix>cmd ...
    if (prefix && content.startsWith(prefix)) {
        const rest = content.slice(prefix.length).trim();
        if (!rest) return null;
        const args = rest.split(/\s+/);
        const commandName = args.shift().toLowerCase();
        return { trigger: 'prefix', commandName, args };
    }

    // 2. Bot mention prefix: <@botId> cmd ... or <@!botId> cmd ...
    if (botId) {
        const mentionRegex = new RegExp(`^<@!?${botId}>(?:\\s+|$)`);
        const match = content.match(mentionRegex);
        if (match) {
            const rest = content.slice(match[0].length).trim();
            if (!rest) return null;
            const args = rest.split(/\s+/);
            const commandName = args.shift().toLowerCase();
            return { trigger: 'mention', commandName, args };
        }
    }

    // 3. No-prefix candidate: first word in message
    const trimmed = content.trim();
    if (!trimmed) return null;
    const args = trimmed.split(/\s+/);
    const commandName = args.shift().toLowerCase();
    return { trigger: 'noprefix', commandName, args };
}

/**
 * Decide whether a parsed message should execute as a bot command.
 * Returns { command, trigger, commandName, args } or null if it should be ignored / treated as normal chat.
 */
function matchAuthorizedCommand(message, { prefix }) {
    const client = message.client;
    const parsed = parseCommandMessage(message.content, {
        prefix,
        botId: client.user?.id,
    });
    if (!parsed) return null;

    const command = resolveCommand(client, parsed.commandName);
    if (!command) return null;

    if (parsed.trigger === 'noprefix') {
        // Non-owners typing `noprefix ...` without prefix/mention must be silently ignored
        if (command.data.name === 'noprefix') {
            if (!isBotOwner(client, message.author.id)) {
                return null;
            }
            return { ...parsed, command };
        }

        // Other commands without prefix/mention require the user to be in the No-Prefix Set
        if (!hasNoPrefix(message.author.id)) {
            return null;
        }
    }

    return { ...parsed, command };
}

module.exports = {
    resolveCommand,
    parseCommandMessage,
    matchAuthorizedCommand,
};
