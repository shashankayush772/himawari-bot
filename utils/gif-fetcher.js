const { EmbedBuilder } = require('discord.js');

const USER_AGENT = 'HimawariBot/3.0 (https://discord.gg/UvQWCYrcAF)';

const OTAKUGIFS_MAP = {
    baka: 'pout',
    bite: 'bite',
    blush: 'blush',
    cry: 'cry',
    cuddle: 'cuddle',
    handhold: 'handhold',
    happy: 'happy',
    highfive: 'cheers',
    hug: 'hug',
    kiss: 'kiss',
    laugh: 'laugh',
    pat: 'pat',
    poke: 'poke',
    punch: 'punch',
    shoot: 'mad',
    slap: 'slap',
    smile: 'smile',
    stare: 'stare',
    think: 'confused',
    wave: 'wave',
    wink: 'wink',
    yeet: 'smack',
};

const WAIFU_PICS_MAP = {
    baka: 'bully',
    bite: 'bite',
    blush: 'blush',
    cry: 'cry',
    cuddle: 'cuddle',
    handhold: 'handhold',
    happy: 'happy',
    highfive: 'highfive',
    hug: 'hug',
    kiss: 'kiss',
    pat: 'pat',
    poke: 'poke',
    punch: 'bonk',
    shoot: 'kill',
    slap: 'slap',
    smile: 'smile',
    wave: 'wave',
    wink: 'wink',
    yeet: 'yeet',
};

async function fetchJson(url, timeoutMs = 4500) {
    const res = await fetch(url, {
        headers: {
            'User-Agent': USER_AGENT,
            'Accept': 'application/json',
        },
        signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
        throw new Error(`HTTP ${res.status} from ${new URL(url).hostname}`);
    }
    return res.json();
}

/**
 * Fetch an anime reaction GIF from nekos.best with automatic fallbacks to OtakuGIFs and waifu.pics.
 * @param {string} action - The reaction category (e.g. 'laugh', 'hug', 'wink')
 * @returns {Promise<{ url: string, footer: string }>}
 */
async function fetchAnimeGif(action) {
    const errors = [];

    // 1. Primary: nekos.best
    try {
        const data = await fetchJson(`https://nekos.best/api/v2/${encodeURIComponent(action)}`);
        const item = data?.results?.[0];
        if (item?.url) {
            return {
                url: item.url,
                footer: item.anime_name ? `Anime: ${item.anime_name}` : 'Powered by nekos.best',
            };
        }
        errors.push('nekos.best: empty results');
    } catch (err) {
        errors.push(`nekos.best: ${err.message}`);
    }

    // 2. Fallback: OtakuGIFs
    const otakuReaction = OTAKUGIFS_MAP[action];
    if (otakuReaction) {
        try {
            const data = await fetchJson(`https://api.otakugifs.xyz/gif?reaction=${encodeURIComponent(otakuReaction)}`);
            if (data?.url) {
                return { url: data.url, footer: 'Powered by OtakuGIFs' };
            }
            errors.push('otakugifs.xyz: empty url');
        } catch (err) {
            errors.push(`otakugifs.xyz: ${err.message}`);
        }
    }

    // 3. Fallback: waifu.pics
    const waifuCat = WAIFU_PICS_MAP[action];
    if (waifuCat) {
        try {
            const data = await fetchJson(`https://api.waifu.pics/sfw/${encodeURIComponent(waifuCat)}`);
            if (data?.url) {
                return { url: data.url, footer: 'Powered by waifu.pics' };
            }
            errors.push('waifu.pics: empty url');
        } catch (err) {
            errors.push(`waifu.pics: ${err.message}`);
        }
    }

    throw new Error(`All GIF providers failed for "${action}" (${errors.join(' | ')})`);
}

/**
 * Shared execution handler for anime GIF reaction commands.
 */
async function executeGifCommand(interaction, { action, messages, color, hasTarget = false }) {
    let targetUser = null;
    if (hasTarget) {
        targetUser = interaction.options.getUser('user');
        if (!targetUser) {
            return interaction.reply({ content: '❌ Please mention a valid user!', ephemeral: true });
        }
    }

    try {
        await interaction.deferReply();
    } catch {
        return; // Interaction already expired
    }

    const template = messages[Math.floor(Math.random() * messages.length)];
    const msg = template
        .replace(/\{user\}/g, hasTarget ? `**${interaction.user.username}**` : interaction.user.username)
        .replace(/\{target\}/g, targetUser ? `**${targetUser.username}**` : '');

    try {
        const gif = await fetchAnimeGif(action);
        const embed = new EmbedBuilder()
            .setDescription(msg)
            .setImage(gif.url)
            .setColor(color)
            .setFooter({ text: gif.footer })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    } catch (err) {
        console.error(`  ⚠️ [GIF] /${action} failed:`, err.message);
        await interaction.editReply(`❌ Could not fetch a ${action} GIF. Try again later!`).catch(() => {});
    }
}

module.exports = { fetchAnimeGif, executeGifCommand, USER_AGENT };
