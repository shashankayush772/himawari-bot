const fs = require('node:fs');
const path = require('node:path');

const detectedOwnerIds = new Set();

function parseIdList(value) {
    if (!value || typeof value !== 'string') return [];
    return value
        .split(',')
        .map(s => s.trim())
        .filter(s => /^\d{17,20}$/.test(s));
}

function getEnvOwnerIds() {
    const ids = new Set([
        ...parseIdList(process.env.OWNER_IDS),
        ...parseIdList(process.env.OWNER_ID),
    ]);

    // Also include ownerID from owner.json if present
    try {
        const ownerFile = path.join(__dirname, '..', 'owner.json');
        if (fs.existsSync(ownerFile)) {
            const parsed = JSON.parse(fs.readFileSync(ownerFile, 'utf8'));
            if (typeof parsed?.ownerID === 'string' && /^\d{17,20}$/.test(parsed.ownerID.trim())) {
                ids.add(parsed.ownerID.trim());
            }
        }
    } catch {}

    return ids;
}

/**
 * Fetch client.application on startup to detect the Discord Application Owner
 * (single User or all members of a Developer Team).
 */
async function initOwners(client) {
    detectedOwnerIds.clear();

    try {
        const app = client?.application;
        if (app) {
            if (typeof app.fetch === 'function') {
                await app.fetch();
            }

            const owner = app.owner;
            if (owner) {
                if (owner.members && typeof owner.members.values === 'function') {
                    // Discord Developer Team
                    for (const member of owner.members.values()) {
                        const memberId = member.id || member.user?.id;
                        if (memberId) detectedOwnerIds.add(memberId);
                    }
                } else if (owner.id) {
                    // Single Application Owner
                    detectedOwnerIds.add(owner.id);
                }
            }
        }
    } catch (err) {
        console.error('  ⚠️ [OWNER] Failed to fetch application owner:', err.message);
    }

    const allOwners = new Set([...detectedOwnerIds, ...getEnvOwnerIds()]);
    if (client) client.ownerIds = allOwners;
    console.log(`  👑 [OWNER] Detected ${allOwners.size} bot owner(s)`);
    return allOwners;
}

function isBotOwner(client, userId) {
    if (!userId) return false;
    if (detectedOwnerIds.has(userId)) return true;
    if (client?.ownerIds?.has(userId)) return true;
    return getEnvOwnerIds().has(userId);
}

module.exports = {
    initOwners,
    isBotOwner,
    parseIdList,
    _detectedOwnerIds: detectedOwnerIds,
};
