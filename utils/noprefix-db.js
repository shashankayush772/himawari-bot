const { MongoClient } = require('mongodb');
const { parseIdList } = require('./owner');

// O(1) lookup Set mirrored from MongoDB `no_prefix_users`
const noPrefixSet = new Set();
// Metadata cache for fast /noprefix list rendering
const noPrefixMeta = new Map(); // userId -> { user_id, added_by, added_at }

let collection = null;
let mongoClient = null;

async function connectNoPrefixMongo() {
    if (collection) return collection;
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.warn('  ⚠️ [NOPREFIX] MONGODB_URI not set! No-Prefix list will only persist in memory.');
        return null;
    }

    try {
        mongoClient = new MongoClient(uri);
        await mongoClient.connect();
        const db = mongoClient.db('himawari_bot');
        collection = db.collection('no_prefix_users');
        await collection.createIndex({ user_id: 1 }, { unique: true }).catch(() => {});
        return collection;
    } catch (err) {
        console.error('  ⚠️ [NOPREFIX] MongoDB connection failed:', err.message);
        return null;
    }
}

/**
 * Load all granted users from MongoDB into the in-memory Set and seed any NO_PREFIX_USERS env IDs.
 */
async function initNoPrefix() {
    await connectNoPrefixMongo();

    if (collection) {
        try {
            const docs = await collection.find({}).toArray();
            noPrefixSet.clear();
            noPrefixMeta.clear();
            for (const doc of docs) {
                if (doc.user_id) {
                    noPrefixSet.add(doc.user_id);
                    noPrefixMeta.set(doc.user_id, {
                        user_id: doc.user_id,
                        added_by: doc.added_by || 'UNKNOWN',
                        added_at: doc.added_at ? new Date(doc.added_at) : new Date(),
                    });
                }
            }
        } catch (err) {
            console.error('  ⚠️ [NOPREFIX] Failed to load users from MongoDB:', err.message);
        }
    }

    // Seed permanent users from NO_PREFIX_USERS env var
    const seededIds = parseIdList(process.env.NO_PREFIX_USERS);
    for (const userId of seededIds) {
        if (!noPrefixSet.has(userId)) {
            await addNoPrefixUser(userId, 'ENV_SEED');
        }
    }

    console.log(`  ⚡ [NOPREFIX] Loaded ${noPrefixSet.size} no-prefix user(s) into memory`);
    return noPrefixSet;
}

/**
 * O(1) check whether a user is allowed to skip the bot prefix.
 */
function hasNoPrefix(userId) {
    return noPrefixSet.has(userId);
}

/**
 * Grant No-Prefix access to a user and persist to MongoDB + Set.
 */
async function addNoPrefixUser(userId, addedBy) {
    if (noPrefixSet.has(userId)) {
        return { added: false, entry: noPrefixMeta.get(userId) };
    }

    const entry = {
        user_id: userId,
        added_by: addedBy || 'UNKNOWN',
        added_at: new Date(),
    };

    if (collection) {
        await collection.updateOne(
            { user_id: userId },
            { $setOnInsert: entry },
            { upsert: true }
        );
    }

    noPrefixSet.add(userId);
    noPrefixMeta.set(userId, entry);
    return { added: true, entry };
}

/**
 * Revoke No-Prefix access from a user in MongoDB + Set.
 */
async function removeNoPrefixUser(userId) {
    if (!noPrefixSet.has(userId)) {
        return { removed: false };
    }

    if (collection) {
        await collection.deleteOne({ user_id: userId });
    }

    noPrefixSet.delete(userId);
    noPrefixMeta.delete(userId);
    return { removed: true };
}

/**
 * Return all No-Prefix users sorted by added_at ascending.
 */
function listNoPrefixUsers() {
    return Array.from(noPrefixMeta.values()).sort(
        (a, b) => new Date(a.added_at).getTime() - new Date(b.added_at).getTime()
    );
}

/**
 * Reset in-memory state (for automated tests).
 */
function _resetNoPrefixMemory() {
    noPrefixSet.clear();
    noPrefixMeta.clear();
}

module.exports = {
    initNoPrefix,
    hasNoPrefix,
    addNoPrefixUser,
    removeNoPrefixUser,
    listNoPrefixUsers,
    _resetNoPrefixMemory,
};
