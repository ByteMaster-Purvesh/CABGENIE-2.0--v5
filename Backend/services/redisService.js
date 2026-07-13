'use strict';

const { createClient } = require('redis');

let redisClient = null;

// Helper to check if redis is connected before operations
const isConnected = () => redisClient && redisClient.isOpen;

/**
 * Connects to Redis Cloud using REDIS_HOST, REDIS_PORT, REDIS_PASSWORD from .env.
 * Falls back gracefully if Redis is unavailable (app continues without session state).
 */
async function connectRedis() {
    try {
        const redisUrl = process.env.REDIS_URL;

        if (redisUrl) {
            // ── URL-based connection (Redis Cloud standard) ───────────────────
            redisClient = createClient({
                url: redisUrl,
                socket: {
                    tls: false,
                    connectTimeout: 10000,
                    reconnectStrategy: (retries) => {
                        if (retries > 5) return new Error('Too many Redis reconnect attempts');
                        return Math.min(retries * 500, 3000);
                    },
                },
            });
        } else {
            // ── Fallback: individual env vars ─────────────────────────────────
            redisClient = createClient({
                socket: {
                    host: process.env.REDIS_HOST || 'localhost',
                    port: parseInt(process.env.REDIS_PORT) || 6379,
                    tls: false,
                    connectTimeout: 10000,
                    reconnectStrategy: (retries) => {
                        if (retries > 5) return new Error('Too many Redis reconnect attempts');
                        return Math.min(retries * 500, 3000);
                    },
                },
                password: process.env.REDIS_PASSWORD || undefined,
            });
        }

        redisClient.on('error',        (err) => console.error('❌ Redis Error:', err.message));
        redisClient.on('connect',      ()    => console.log('✅ Redis Cloud connected for real-time state'));
        redisClient.on('reconnecting', ()    => console.log('🔄 Redis reconnecting...'));

        await redisClient.connect();
    } catch (error) {
        console.error('❌ Redis connection failed (non-fatal):', error.message);
        redisClient = null; // ensure reads/writes fall back to null-safe guards below
    }
}

// 1️⃣ Nearby Available Cabs (TOP PRIORITY)
// Key: cabs:available (GEO SET)
async function updateDriverLocation(driverId, lat, lng) {
    if (!isConnected()) return false;
    try {
        await redisClient.geoAdd('cabs:available', {
            longitude: Number(lng),
            latitude: Number(lat),
            member: String(driverId)
        });
        return true;
    } catch (err) {
        console.error('Redis updateDriverLocation error:', err.message);
        return false;
    }
}

async function removeDriverLocation(driverId) {
    if (!isConnected()) return false;
    try {
        await redisClient.zRem('cabs:available', String(driverId));
        return true;
    } catch (err) {
        console.error('Redis removeDriverLocation error:', err.message);
        return false;
    }
}

async function getNearbyCabs(lat, lng, radiusKm = 5) {
    if (!isConnected()) return [];
    try {
        // node-redis >= 4 uses geoSearch
        const results = await redisClient.geoSearchWith(
            'cabs:available',
            { longitude: Number(lng), latitude: Number(lat) },
            { radius: radiusKm, unit: 'km' },
            ['WITHCOORD', 'WITHDIST'],
            { SORT: 'ASC' }
        );
        
        return results.map(cab => ({
            driverId: cab.member,
            lat: cab.coordinates.latitude,
            lng: cab.coordinates.longitude,
            distance: cab.distance
        }));
    } catch (err) {
        console.error('Redis getNearbyCabs error:', err.message);
        return [];
    }
}


// 2️⃣ Active Ride Tracking
// Key: trip:active:<bookingId> (HASH)
async function saveActiveTrip(bookingId, tripData) {
    if (!isConnected()) return false;
    try {
        const key = `trip:active:${bookingId}`;
        // Store as hash (flatten objects first or store as stringified JSON if nested)
        // For simplicity and speed, storing stringified JSON in a simple key is also fine, 
        // but Hash allows partial updates (e.g. updating lat/lng)
        
        // Ensure values are strings for HSET
        const stringifiedData = Object.entries(tripData).reduce((acc, [k, v]) => {
            acc[k] = typeof v === 'object' ? JSON.stringify(v) : String(v);
            return acc;
        }, {});

        await redisClient.hSet(key, stringifiedData);
        await redisClient.expire(key, 7200); // 2 hours TTL
        return true;
    } catch (err) {
        console.error('Redis saveActiveTrip error:', err.message);
        return false;
    }
}

async function getActiveTrip(bookingId) {
    if (!isConnected()) return null;
    try {
        const data = await redisClient.hGetAll(`trip:active:${bookingId}`);
        if (Object.keys(data).length === 0) return null;
        return data; // Note: values are strings, may need parsing by consumer
    } catch (err) {
        console.error('Redis getActiveTrip error:', err.message);
        return null;
    }
}

async function updateActiveTripStatus(bookingId, status) {
    if (!isConnected()) return false;
    try {
        await redisClient.hSet(`trip:active:${bookingId}`, 'status', status);
        return true;
    } catch (err) {
        console.error('Redis updateActiveTripStatus error:', err.message);
        return false;
    }
}

async function removeActiveTrip(bookingId) {
    if (!isConnected()) return false;
    try {
        await redisClient.del(`trip:active:${bookingId}`);
        return true;
    } catch (err) {
        console.error('Redis removeActiveTrip error:', err.message);
        return false;
    }
}

// 3️⃣ Authentication Tokens / Sessions
// Key: auth:session:<userId> or auth:blacklist:<token>
async function saveUserSession(userId, token) {
    if (!isConnected()) return false;
    try {
        await redisClient.set(`auth:session:${userId}`, token, { EX: 86400 }); // 1 day
        return true;
    } catch (err) {
        console.error('Redis saveUserSession error:', err.message);
        return false;
    }
}

async function blacklistToken(token) {
    if (!isConnected()) return false;
    try {
        await redisClient.set(`auth:blacklist:${token}`, '1', { EX: 86400 }); // Assuming max token life is 1 day
        return true;
    } catch (err) {
        console.error('Redis blacklistToken error:', err.message);
        return false;
    }
}

async function isTokenBlacklisted(token) {
    if (!isConnected()) return false;
    try {
        const exists = await redisClient.exists(`auth:blacklist:${token}`);
        return exists === 1;
    } catch (err) {
        console.error('Redis isTokenBlacklisted error:', err.message);
        return false; // Fail open or closed? Usually open if cache is down, rely on JWT verify
    }
}


// 4️⃣ AI Conversation Context (SHORT MEMORY) + Session Language
// Key: ai:context:<socketId>
async function getConversationState(sessionId) {
    if (!isConnected()) return { history: [], sessionLanguage: 'auto' };
    try {
        const data = await redisClient.get(`ai:context:${sessionId}`);
        return data ? JSON.parse(data) : { history: [], sessionLanguage: 'auto' };
    } catch (err) {
        console.warn('⚠️  Redis getConversationState failed:', err.message);
        return { history: [], sessionLanguage: 'auto' };
    }
}

async function saveConversationState(sessionId, state) {
    if (!isConnected()) return false;
    try {
        // Ensure we only store short memory to save space (max 10 items)
        if (state.history && state.history.length > 10) {
            state.history = state.history.slice(-10);
        }
        await redisClient.set(
            `ai:context:${sessionId}`,
            JSON.stringify(state),
            { EX: 1800 }  // expire after 30 mins
        );
        return true;
    } catch (err) {
        console.warn('⚠️  Redis saveConversationState failed:', err.message);
        return false;
    }
}

/**
 * Saves just the session language detected by the AI to Redis.
 * Allows subsequent messages to know the language context without re-detecting.
 * @param {string} sessionId
 * @param {string} detectedLang  ISO 639-1 code, e.g. "hi", "mr", "ta", "fr"
 */
async function saveSessionLanguage(sessionId, detectedLang) {
    if (!isConnected() || !detectedLang) return false;
    try {
        const state = await getConversationState(sessionId);
        state.sessionLanguage = detectedLang;
        return await saveConversationState(sessionId, state);
    } catch (err) {
        console.warn('⚠️  Redis saveSessionLanguage failed:', err.message);
        return false;
    }
}

// 5️⃣ WebSocket / Socket Mapping
// Key: socket:<userId>
async function mapSocketToUser(userId, socketId) {
    if (!isConnected()) return false;
    try {
        await redisClient.set(`socket:${userId}`, socketId, { EX: 3600 }); // 1 hr TTL, usually refreshed by ping
        return true;
    } catch (err) {
        console.error('Redis mapSocketToUser error:', err.message);
        return false;
    }
}

async function getUserSocket(userId) {
    if (!isConnected()) return null;
    try {
        return await redisClient.get(`socket:${userId}`);
    } catch (err) {
        console.error('Redis getUserSocket error:', err.message);
        return null;
    }
}

async function removeSocketMapping(userId) {
    if (!isConnected()) return false;
    try {
        await redisClient.del(`socket:${userId}`);
        return true;
    } catch (err) {
        console.error('Redis removeSocketMapping error:', err.message);
        return false;
    }
}

// 6️⃣ Cached Route / ETA Results
// Key: route:cache:<hash>
async function saveRouteCache(hash, data) {
    if (!isConnected()) return false;
    try {
        await redisClient.set(`route:cache:${hash}`, JSON.stringify(data), { EX: 600 }); // 10 mins
        return true;
    } catch (err) {
        console.error('Redis saveRouteCache error:', err.message);
        return false;
    }
}

async function getRouteCache(hash) {
    if (!isConnected()) return null;
    try {
        const data = await redisClient.get(`route:cache:${hash}`);
        return data ? JSON.parse(data) : null;
    } catch (err) {
        console.error('Redis getRouteCache error:', err.message);
        return null;
    }
}

module.exports = { 
    connectRedis, 
    getRedisClient: () => redisClient,
    // Cab GEO
    updateDriverLocation, removeDriverLocation, getNearbyCabs,
    // Live Trips
    saveActiveTrip, getActiveTrip, updateActiveTripStatus, removeActiveTrip,
    // Auth Sessions
    saveUserSession, blacklistToken, isTokenBlacklisted,
    // AI Context + Session Language
    getConversationState, saveConversationState, saveSessionLanguage,
    // Socket Mapping
    mapSocketToUser, getUserSocket, removeSocketMapping,
    // Route Cache
    saveRouteCache, getRouteCache
};
