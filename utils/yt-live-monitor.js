const axios = require('axios');
const { MongoClient } = require('mongodb');

// ── MongoDB Connection ─────────────────────────────────────
let db = null;
let collection = null;
let cachedData = null;

// Cache checked non-live videos in memory so normal uploads aren't re-queried every cycle
const checkedNonLive = new Map(); // videoId -> timestamp
const NON_LIVE_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

// Track quota-exhausted API keys temporarily to avoid spamming 403 errors
const exhaustedKeys = new Map(); // apiKey -> retryAfterTimestamp
const QUOTA_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes
let quotaWarningLoggedAt = 0;

function getApiKeys() {
    const raw = [
        process.env.YOUTUBE_API_KEYS,
        process.env.YOUTUBE_API_KEY,
        process.env.YOUTUBE_API_KEY_2,
        process.env.YOUTUBE_API_KEY_3,
    ].filter(Boolean);

    const keys = [];
    for (const entry of raw) {
        for (const part of entry.split(',')) {
            const trimmed = part.trim();
            if (trimmed && !keys.includes(trimmed)) {
                keys.push(trimmed);
            }
        }
    }
    return keys;
}

function getAvailableApiKey() {
    const keys = getApiKeys();
    const now = Date.now();
    for (const key of keys) {
        const retryAt = exhaustedKeys.get(key);
        if (!retryAt || now >= retryAt) {
            exhaustedKeys.delete(key);
            return key;
        }
    }
    return null;
}

function markKeyQuotaExhausted(key) {
    exhaustedKeys.set(key, Date.now() + QUOTA_COOLDOWN_MS);
}

function isQuotaError(err) {
    const status = err?.response?.status;
    const reason = err?.response?.data?.error?.errors?.[0]?.reason;
    const msg = err?.response?.data?.error?.message || '';
    return status === 403 && (reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || msg.toLowerCase().includes('quota'));
}

async function ytApiGet(url, params) {
    const keys = getApiKeys();
    if (keys.length === 0) return null;

    let lastErr = null;
    for (let attempt = 0; attempt < keys.length; attempt++) {
        const key = getAvailableApiKey();
        if (!key) {
            const now = Date.now();
            if (now - quotaWarningLoggedAt > QUOTA_COOLDOWN_MS) {
                quotaWarningLoggedAt = now;
                console.warn('  ⚠️ [YT-LIVE] All YouTube API keys hit daily quota. Pausing API checks for 30 minutes.');
            }
            return null;
        }

        try {
            return await axios.get(url, {
                params: { ...params, key },
                timeout: 10000,
            });
        } catch (err) {
            lastErr = err;
            if (isQuotaError(err)) {
                markKeyQuotaExhausted(key);
                console.warn(`  ⚠️ [YT-LIVE] YouTube API key exhausted quota (key #${keys.indexOf(key) + 1}/${keys.length}), rotating...`);
                continue;
            }
            throw err;
        }
    }

    if (lastErr && !isQuotaError(lastErr)) throw lastErr;
    return null;
}

async function connectMongo() {
    if (db) return; // Already connected
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error('  ⚠️ [YT-LIVE] MONGODB_URI not set! Data will NOT persist across restarts.');
        return;
    }
    try {
        const client = new MongoClient(uri);
        await client.connect();
        db = client.db('himawari');
        collection = db.collection('ytnotify');
        console.log('  ✅ [YT-LIVE] Connected to MongoDB');
    } catch (err) {
        console.error('  ⚠️ [YT-LIVE] MongoDB connection failed:', err.message);
    }
}

// ── Load / Save ────────────────────────────────────────────
async function loadDataAsync() {
    if (cachedData) return cachedData;

    await connectMongo();
    if (collection) {
        try {
            const doc = await collection.findOne({ _id: 'ytnotify_data' });
            if (doc) {
                cachedData = { guilds: doc.guilds || {}, notified: doc.notified || [], pendingLives: doc.pendingLives || {} };
                return cachedData;
            }
        } catch (err) {
            console.error('  ⚠️ [YT-LIVE] Failed to load from MongoDB:', err.message);
        }
    }
    cachedData = { guilds: {}, notified: [], pendingLives: {} };
    return cachedData;
}

async function saveDataAsync(data) {
    cachedData = data;

    await connectMongo();
    if (collection) {
        try {
            await collection.updateOne(
                { _id: 'ytnotify_data' },
                { $set: { guilds: data.guilds, notified: data.notified, pendingLives: data.pendingLives } },
                { upsert: true }
            );
        } catch (err) {
            console.error('  ⚠️ [YT-LIVE] Failed to save to MongoDB:', err.message);
        }
    }
}

// Synchronous wrappers for backward compatibility (used by ytnotify.js command)
function loadData() {
    if (cachedData) return cachedData;
    return { guilds: {}, notified: [], pendingLives: {} };
}

function saveData(data) {
    cachedData = data;
    saveDataAsync(data).catch(err => console.error('  ⚠️ [YT-LIVE] Background save failed:', err.message));
}

// ── Extract Channel ID from URL ────────────────────────────
async function resolveChannelId(input) {
    // 1. Direct channel ID or /channel/UC... URL costs 0 quota
    const directMatch = input.match(/(?:youtube\.com\/channel\/|^)(UC[\w-]{22})(?:[/?]|$)/i);
    if (directMatch) {
        const channelId = directMatch[1];
        const resp = await ytApiGet('https://www.googleapis.com/youtube/v3/channels', {
            part: 'snippet',
            id: channelId,
        }).catch(() => null);
        const name = resp?.data?.items?.[0]?.snippet?.title || channelId;
        return { id: channelId, name };
    }

    if (getApiKeys().length === 0) {
        console.error('  ⚠️ [YT-LIVE] YOUTUBE_API_KEY is not set!');
        return null;
    }

    try {
        let query = input.trim();
        let handle = null;

        if (query.includes('youtube.com/')) {
            const handleMatch = query.match(/youtube\.com\/@([^/?]+)/);
            if (handleMatch) {
                handle = handleMatch[1];
            } else {
                const pathMatch = query.match(/youtube\.com\/(?:c\/|user\/)?([^/?]+)/);
                if (pathMatch) query = pathMatch[1];
            }
        } else if (query.startsWith('@')) {
            handle = query.slice(1);
        }

        // 2. Try channels?forHandle (costs 1 unit instead of 100 for search)
        if (handle) {
            const handleResp = await ytApiGet('https://www.googleapis.com/youtube/v3/channels', {
                part: 'snippet',
                forHandle: handle,
            });
            if (handleResp?.data?.items?.length > 0) {
                const ch = handleResp.data.items[0];
                return { id: ch.id, name: ch.snippet.title };
            }
        }

        // 3. Fallback to search endpoint (100 units)
        const resp = await ytApiGet('https://www.googleapis.com/youtube/v3/search', {
            part: 'snippet',
            type: 'channel',
            q: handle || query,
        });

        if (resp?.data?.items?.length > 0) {
            const channel = resp.data.items[0];
            return {
                id: channel.snippet.channelId,
                name: channel.snippet.channelTitle || channel.snippet.title,
            };
        }
    } catch (err) {
        console.error('  ⚠️ [YT-LIVE] API Channel Resolve Error:', err.response?.data || err.message);
    }
    return null;
}

function decodeXmlEntities(str) {
    return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}

// ── Fetch latest videos via free YouTube RSS feed (0 quota) ─
async function fetchRSS(channelId) {
    try {
        const resp = await axios.get(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
            timeout: 8000,
            headers: { 'User-Agent': 'HimawariBot/3.0 (https://discord.gg/UvQWCYrcAF)' },
        });

        const xml = typeof resp.data === 'string' ? resp.data : '';
        const entries = [];
        const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
        let match;

        while ((match = entryRegex.exec(xml)) !== null && entries.length < 5) {
            const block = match[1];
            const videoId = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1]?.trim();
            const title = decodeXmlEntities(block.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() || 'Live Stream');
            const published = block.match(/<published>([^<]+)<\/published>/)?.[1]?.trim() || null;
            const authorName = decodeXmlEntities(block.match(/<author>\s*<name>([\s\S]*?)<\/name>/)?.[1]?.trim() || 'YouTube Channel');

            if (videoId) {
                entries.push({
                    videoId,
                    title,
                    published,
                    authorName,
                    thumbnail: `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
                });
            }
        }

        if (entries.length > 0) return entries;
    } catch {
        // Fallback to API playlistItems below if RSS temporarily fails
    }

    // Fallback: YouTube Data API playlistItems (costs 1 unit)
    try {
        const playlistId = channelId.replace(/^UC/, 'UU');
        const resp = await ytApiGet('https://www.googleapis.com/youtube/v3/playlistItems', {
            part: 'snippet',
            playlistId,
            maxResults: 5,
        });

        const entries = [];
        if (resp?.data?.items) {
            for (const item of resp.data.items) {
                const snippet = item.snippet;
                const videoId = snippet.resourceId?.videoId;
                if (videoId) {
                    entries.push({
                        videoId,
                        title: snippet.title,
                        published: snippet.publishedAt,
                        authorName: snippet.channelTitle,
                        thumbnail: snippet.thumbnails?.maxres?.url || snippet.thumbnails?.high?.url || `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`,
                    });
                }
            }
        }
        return entries;
    } catch (err) {
        console.error(`  ⚠️ [YT-LIVE] API fetch latest videos failed for ${channelId}:`, err.response?.data || err.message);
        return [];
    }
}

// ── Batch check up to 50 videos at once (1 quota unit total) ─
async function checkIfLiveBatch(videoIds) {
    const results = new Map();
    if (!videoIds.length) return results;

    for (let i = 0; i < videoIds.length; i += 50) {
        const chunk = videoIds.slice(i, i + 50);
        try {
            const resp = await ytApiGet('https://www.googleapis.com/youtube/v3/videos', {
                part: 'snippet,liveStreamingDetails',
                id: chunk.join(','),
            });

            if (!resp?.data?.items) continue;

            for (const video of resp.data.items) {
                const broadcast = video.snippet?.liveBroadcastContent;
                const isLiveNow = broadcast === 'live';
                const isUpcoming = broadcast === 'upcoming';
                const viewers = video.liveStreamingDetails?.concurrentViewers
                    ? parseInt(video.liveStreamingDetails.concurrentViewers, 10)
                    : null;

                results.set(video.id, { isLiveNow, isUpcoming, viewers });
            }
        } catch (err) {
            console.error(`  ⚠️ [YT-LIVE] Batch live check failed:`, err.response?.data || err.message);
        }
    }

    return results;
}

// ── Send notification embed ────────────────────────────────
async function sendLiveNotification(client, discordChannelId, entry, mentionRole, customMessage) {
    try {
        const channel = await client.channels.fetch(discordChannelId);
        if (!channel) return;

        const streamUrl = `https://www.youtube.com/watch?v=${entry.videoId}`;

        let messageText;
        if (customMessage) {
            messageText = customMessage.replace(/\{link\}/gi, streamUrl);
            if (!messageText.includes(streamUrl)) {
                messageText += `\n${streamUrl}`;
            }
        } else {
            const cuteMessages = [
                `OMG! 🎀 **${entry.authorName}** is live right now! Come watch! ✨\n${streamUrl}`,
                `Popcorn time! 🍿 **${entry.authorName}** just started streaming! 💖\n${streamUrl}`,
                `Hurry up! 🏃‍♀️ **${entry.authorName}** is LIVE! Don't miss it! 🎮\n${streamUrl}`,
                `A wild livestream appeared! 🌟 Catch **${entry.authorName}** live right now! 🎉\n${streamUrl}`,
                `Grab your snacks! 🍪 **${entry.authorName}** is officially LIVE! 🎈\n${streamUrl}`,
            ];
            messageText = cuteMessages[Math.floor(Math.random() * cuteMessages.length)];
        }

        let mention = '';
        if (mentionRole) {
            mention = mentionRole === channel.guild.id ? '@everyone' : `<@&${mentionRole}>`;
        }

        const finalContent = mention ? `${mention}\n${messageText}` : messageText;
        await channel.send({ content: finalContent });
        console.log(`  📺 [YT-LIVE] Sent live notification for "${entry.title}" by ${entry.authorName}`);
    } catch (err) {
        console.error(`  ⚠️ [YT-LIVE] Failed to send notification:`, err.message);
    }
}

// ── Main polling loop ──────────────────────────────────────
async function pollYouTubeLive(client) {
    const data = await loadDataAsync();
    let changed = false;
    const now = Date.now();

    // Prune expired non-live cache entries
    for (const [videoId, expiresAt] of checkedNonLive.entries()) {
        if (now >= expiresAt) checkedNonLive.delete(videoId);
    }

    // Keep notified list manageable
    if (data.notified.length > 500) {
        data.notified = data.notified.slice(-200);
        changed = true;
    }

    // Collect all candidate video IDs across all tracked channels (using free RSS)
    const candidateChecks = []; // { guildId, guildConfig, track, entry, notifKey }
    const videoIdsToQuery = new Set();

    // Deduplicate RSS fetches per unique YouTube channelId
    const uniqueChannelIds = new Set();
    for (const guildConfig of Object.values(data.guilds)) {
        for (const track of guildConfig.tracks || []) {
            uniqueChannelIds.add(track.channelId);
        }
    }

    const rssByChannel = new Map();
    for (const channelId of uniqueChannelIds) {
        rssByChannel.set(channelId, await fetchRSS(channelId));
    }

    for (const [guildId, guildConfig] of Object.entries(data.guilds)) {
        if (!guildConfig.tracks || guildConfig.tracks.length === 0) continue;

        for (const track of guildConfig.tracks) {
            const entries = rssByChannel.get(track.channelId) || [];
            for (const entry of entries.slice(0, 5)) {
                const notifKey = `${guildId}:${entry.videoId}`;
                if (data.notified.includes(notifKey)) continue;
                if (data.pendingLives?.[notifKey]) continue; // Will be checked via pendingLives below

                // Skip videos already verified as regular non-live uploads
                const nonLiveUntil = checkedNonLive.get(entry.videoId);
                if (nonLiveUntil && now < nonLiveUntil) continue;

                candidateChecks.push({ guildId, guildConfig, track, entry, notifKey });
                videoIdsToQuery.add(entry.videoId);
            }
        }
    }

    // Also include pending scheduled streams
    for (const [notifKey, pending] of Object.entries(data.pendingLives || {})) {
        if (data.notified.includes(notifKey)) {
            delete data.pendingLives[notifKey];
            changed = true;
            continue;
        }
        videoIdsToQuery.add(pending.videoId);
    }

    // Nothing new to check -> 0 API quota used!
    if (videoIdsToQuery.size === 0) {
        if (changed) await saveDataAsync(data);
        return;
    }

    // Single batched API call (or 1 per 50 videos)
    const statusMap = await checkIfLiveBatch([...videoIdsToQuery]);

    // Process new candidates
    for (const { guildConfig, track, entry, notifKey } of candidateChecks) {
        const status = statusMap.get(entry.videoId);
        if (!status) continue; // API paused/failed; retry next cycle

        if (status.isLiveNow) {
            await sendLiveNotification(client, track.discordChannelId, entry, track.mentionRole, guildConfig.customMessage);
            data.notified.push(notifKey);
            changed = true;
            await saveDataAsync(data);
        } else if (status.isUpcoming) {
            if (!data.pendingLives[notifKey]) {
                data.pendingLives[notifKey] = {
                    videoId: entry.videoId,
                    channelId: track.channelId,
                    discordChannelId: track.discordChannelId,
                    mentionRole: track.mentionRole,
                    title: entry.title,
                    authorName: entry.authorName,
                    thumbnail: entry.thumbnail,
                };
                changed = true;
                console.log(`  ⏳ [YT-LIVE] Scheduled live detected: "${entry.title}" — waiting for it to start`);
            }
        } else {
            // Regular uploaded video or ended stream — cache so we don't re-query it every cycle
            checkedNonLive.set(entry.videoId, now + NON_LIVE_CACHE_TTL_MS);
        }
    }

    // Process pending scheduled streams
    for (const [notifKey, pending] of Object.entries(data.pendingLives || {})) {
        const status = statusMap.get(pending.videoId);
        if (!status) continue;

        if (status.isLiveNow) {
            const pendingGuildId = notifKey.split(':')[0];
            const pendingGuildConfig = data.guilds[pendingGuildId];
            await sendLiveNotification(client, pending.discordChannelId, pending, pending.mentionRole, pendingGuildConfig?.customMessage);
            data.notified.push(notifKey);
            delete data.pendingLives[notifKey];
            changed = true;
            await saveDataAsync(data);
        } else if (!status.isUpcoming) {
            // Stream ended or was cancelled without going live
            delete data.pendingLives[notifKey];
            checkedNonLive.set(pending.videoId, now + NON_LIVE_CACHE_TTL_MS);
            changed = true;
        }
    }

    if (changed) await saveDataAsync(data);
}

// ── Start the monitor ──────────────────────────────────────
async function startYouTubeLiveMonitor(client) {
    await loadDataAsync();
    const keyCount = getApiKeys().length;
    console.log(`  📺 [YT-LIVE] Monitor started (RSS + batched checks every 2 minutes • ${keyCount} API key${keyCount === 1 ? '' : 's'} loaded)`);

    setTimeout(() => pollYouTubeLive(client), 30_000);
    setInterval(() => pollYouTubeLive(client), 120_000);
}

module.exports = { loadData, saveData, loadDataAsync, saveDataAsync, resolveChannelId, startYouTubeLiveMonitor };
