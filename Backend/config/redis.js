'use strict';

const { createClient } = require('redis');

let redisClient;

/**
 * Connects to Redis using REDIS_URL (preferred) or individual
 * REDIS_HOST / REDIS_PORT / REDIS_PASSWORD env vars as fallback.
 *
 * Connection URL format:
 *   redis://:PASSWORD@HOST:PORT
 * Example:
 *   redis://:xCBKam4MpVntBjpAxH63oiBKvyNJ7jtd@redis-12006.crce292.ap-south-1-2.ec2.cloud.redislabs.com:12006
 */
const connectRedis = async () => {
    try {
        const redisUrl = process.env.REDIS_URL;

        if (redisUrl) {
            // ── URL-based connection (Redis Cloud standard) ───────────────────
            console.log('🔗 Redis: Connecting via REDIS_URL...');
            redisClient = createClient({
                url: redisUrl,
                socket: {
                    tls: false,          // Redis Cloud on port 12006 uses plain TCP
                    connectTimeout: 10000,
                    reconnectStrategy: (retries) => {
                        if (retries > 5) {
                            console.error('Redis: too many reconnect attempts, giving up.');
                            return new Error('Too many Redis reconnect attempts');
                        }
                        return Math.min(retries * 500, 3000);
                    },
                },
            });
        } else {
            // ── Fallback: individual host/port/password env vars ──────────────
            console.log('🔗 Redis: REDIS_URL not set — connecting via host/port...');
            redisClient = createClient({
                socket: {
                    host: process.env.REDIS_HOST || 'localhost',
                    port: parseInt(process.env.REDIS_PORT) || 6379,
                    tls: false,
                    connectTimeout: 10000,
                    reconnectStrategy: (retries) => {
                        if (retries > 5) {
                            console.error('Redis: too many reconnect attempts, giving up.');
                            return new Error('Too many Redis reconnect attempts');
                        }
                        return Math.min(retries * 500, 3000);
                    },
                },
                password: process.env.REDIS_PASSWORD || undefined,
            });
        }

        redisClient.on('error',        (err) => console.error('❌ Redis Client Error:', err.message));
        redisClient.on('connect',      ()    => console.log('✅ Redis Cloud connected successfully'));
        redisClient.on('ready',        ()    => console.log('🟢 Redis Client is ready'));
        redisClient.on('reconnecting', ()    => console.log('🔄 Redis reconnecting...'));

        await redisClient.connect();
    } catch (error) {
        console.error('❌ Redis failed to connect:', error.message);
        // Don't crash the app — Redis is optional (fallback to in-memory defaults)
        redisClient = null;
    }
};

const getRedisClient = () => {
    if (!redisClient || !redisClient.isOpen) {
        return null; // safe null instead of throwing — callers guard with isConnected()
    }
    return redisClient;
};

module.exports = { connectRedis, getRedisClient };
