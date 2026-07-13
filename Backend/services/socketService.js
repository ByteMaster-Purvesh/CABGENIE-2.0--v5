const { Server } = require("socket.io");
const { createAgentConnection } = require("./agentService");
const { getConversationState } = require("./redisService");

/**
 * Sets up Socket.IO server.
 * Each connected client gets its own Deepgram Voice Agent session.
 * The agent handles: STT (Deepgram Nova-2) → AI (Gemini 2.5 Flash) → TTS (Aura-2)
 */
function setupSocketIO(server) {
    const io = new Server(server, {
        cors: {
            origin: [
                "http://localhost:5173",
                "http://localhost:8080",
                "http://localhost:8081",
                "http://localhost:3000",
            ],
            methods: ["GET", "POST"],
        },
        // Allow binary data (Buffer/ArrayBuffer) to pass through without JSON serialization
        maxHttpBufferSize: 1e7, // 10MB max per message
    });

    const jwt = require('jsonwebtoken');
    const cookie = require('cookie');

    io.use((socket, next) => {
        try {
            let token = null;
            // 1. Try handshake auth
            if (socket.handshake.auth && socket.handshake.auth.token) {
                token = socket.handshake.auth.token;
            } 
            // 2. Try cookies
            else if (socket.request.headers.cookie) {
                const cookies = cookie.parse(socket.request.headers.cookie);
                token = cookies.token;
            }

            if (!token) {
                return next(new Error('Authentication error: Token not found'));
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRATE);
            socket.user = decoded; // Attach user payload to socket
            next();
        } catch (error) {
            next(new Error(`Authentication error: ${error.message}`));
        }
    });

    io.on("connection", (socket) => {
        // 🚨 SOCKET INSTANCE LOG
        console.log(`✅ NEW SOCKET CONNECTED: ${socket.id} | User: ${socket.user.id || socket.user.username} | Role: ${socket.user.role} | Total: ${io.engine.clientsCount}`);

        // ─── Driver Live Tracking ──────────────────────────────────────────
        socket.on('driver-location-update', async (data) => {
            if (socket.user.role !== 'driver') return; // Only drivers can update location

            const { lat, lng, providerId, driverId } = data;
            if (!lat || !lng) return;

            try {
                // 1. Update Redis (TTL 5 mins to auto-expire stale locations)
                const redisKey = `driver_loc:${driverId}`;
                const { getRedisClient, updateDriverLocation } = require('./redisService');
                const redis = getRedisClient();
                if (redis) {
                    await redis.set(redisKey, JSON.stringify({
                        lat, lng, providerId, updated: Date.now()
                    }), { EX: 300 });
                    // Also update the GEO index
                    await updateDriverLocation(driverId, lat, lng);
                }

                // 2. Broadcast to all passengers watching this trip
                // Use a standard tripId format, or broadcast to the driver's own tracking room
                io.to(`trip_${driverId}`).emit('tripUpdate', {
                    lat, lng, driverId, updated: Date.now()
                });

                // 3. Update MongoDB LiveLocation
                try {
                    const LiveLocation = require('../model/live_location.model');
                    await LiveLocation.findOneAndUpdate(
                        { driverId },
                        { 
                            providerId, 
                            location: { type: 'Point', coordinates: [lng, lat] },
                            lastUpdated: new Date()
                        },
                        { upsert: true, new: true }
                    );
                } catch(mongoErr) {
                    console.warn(`[MongoDB Warning] Could not update LiveLocation for driverId ${driverId}:`, mongoErr.message);
                }

            } catch (err) {
                console.error(`Error updating driver location for ${driverId}:`, err.message);
            }
        });

        // Passenger subscribes to a specific driver's trip location
        socket.on('join-trip', (tripId) => {
            console.log(`📡 User ${socket.id} joined trip tracking room: ${tripId}`);
            socket.join(`trip_${tripId}`);
        });

        let agentConnection = null;

        // ─── Start Agent Session ─────────────────────────────────────────────
        socket.on("start-listening", async (payload) => {
            // payload may carry { language } from the frontend language selector
            const clientLanguage = (typeof payload === 'object' && payload?.language) ? payload.language : 'en';

            // Clean up any existing session first
            if (agentConnection) {
                agentConnection.close();
                agentConnection = null;
            }

            console.log(`🎙️ Starting Voice Agent session for: ${socket.id} | Language: ${clientLanguage}`);

            // Get user info from Redis (set by auth flow)
            let userName = "Passenger";
            try {
                const state = await getConversationState(socket.id);
                if (state?.userName) userName = state.userName;
            } catch (e) {
                console.warn("Could not load user state from Redis:", e.message);
            }

            // Pull optional context from Redis state
            let userGender   = null;
            let weatherInfo  = 'Clear skies.';
            let isRainy      = false;
            let rideHistory  = 'No previous ride history available.';

            try {
                const state = await getConversationState(socket.id);
                if (state?.gender)      userGender  = state.gender;
                if (state?.weatherInfo) weatherInfo = state.weatherInfo;
                if (state?.isRainy)     isRainy     = state.isRainy;
                if (state?.rideHistory) rideHistory = state.rideHistory;
            } catch (e) {
                console.warn('Could not load extended state from Redis:', e.message);
            }

            agentConnection = createAgentConnection({
                userName,
                gender:      userGender,
                weatherInfo,
                isRainy,
                rideHistory,
                language:    clientLanguage,  // ← pass selected language to agent

                // Aura-2 TTS audio → raw PCM16 binary to frontend
                onAudio: (audioChunk) => {
                    socket.emit('ai-audio-chunk', audioChunk);
                },

                // User speech transcript
                onTranscript: (text) => {
                    console.log(`📝 Transcript [${socket.id}]: ${text}`);
                    socket.emit('final-transcript', text);
                },

                // Agent text response
                onAgentText: (text) => {
                    console.log(`🤖 Agent [${socket.id}]: ${text.substring(0, 80)}...`);
                    socket.emit('ai-text-chunk', text);
                },

                // Conversation mode changed (general | cabgenie_domain | action)
                onConversationMode: (mode) => {
                    socket.emit('conversation-mode', { mode });
                },

                // ─── TTS Feedback Loop Prevention ────────────────────────────
                // When the AI starts speaking, pause the STT stream so the
                // microphone doesn't pick up the speaker and create a loop.
                onAgentStartedSpeaking: () => {
                    console.log(`🔇 [Socket] Agent started speaking — pausing STT for ${socket.id}`);
                    socket.emit('agent-speaking');   // tell frontend to gate mic audio
                    agentConnection?.pauseSTT();     // pause Deepgram STT processing
                },

                // When AI audio finishes, resume the STT stream.
                onAgentAudioDone: () => {
                    console.log(`🎤 [Socket] Agent finished speaking — resuming STT for ${socket.id}`);
                    // Small delay to let speaker audio decay before re-opening mic
                    setTimeout(() => {
                        socket.emit('agent-done');       // tell frontend to resume
                        agentConnection?.resumeSTT();    // resume Deepgram STT
                    }, 500);
                },

                // Consent-confirmed booking → trigger booking UI
                onBookingReady: ({ pickup, drop, passengers, vehicleType }) => {
                    console.log(`🚕 Booking confirmed [${socket.id}]: ${pickup} → ${drop}`);
                    socket.emit('ai-tool-call', {
                        name: 'bookCab',
                        args: { pickup, drop, passengers, vehicleType },
                    });
                },

                onError: (err) => {
                    console.error(`❌ Agent error [${socket.id}]:`, err.message);
                    socket.emit('agent-error', { message: err.message });
                },

                onClose: () => {
                    console.log(`🔌 Agent session closed: ${socket.id}`);
                    agentConnection = null;
                },
            });
        });

        // ─── Stream Mic Audio to Agent ───────────────────────────────────────
        socket.on("audio-chunk", (audioData) => {
            if (agentConnection) {
                // audioData comes as ArrayBuffer from frontend PCM16 capture
                agentConnection.sendAudio(Buffer.from(audioData));
            }
        });

        // ─── Typed Text Input to Agent ───────────────────────────────────────
        socket.on("text-message", (text) => {
            if (agentConnection) {
                console.log(`💬 Text message [${socket.id}]: ${text}`);
                agentConnection.sendText(text);
                socket.emit("interim-transcript", text);
            }
        });

        // ─── Stop Agent Session ──────────────────────────────────────────────
        socket.on("stop-listening", () => {
            console.log(`⏹️ Stopping Voice Agent session for: ${socket.id}`);
            if (agentConnection) {
                agentConnection.close();
                agentConnection = null;
            }
        });

        // ─── Barge-in (user interrupted agent) ──────────────────────────────
        socket.on("barge-in", () => {
            console.log(`⚡ Barge-in from: ${socket.id}`);
            // Deepgram Voice Agent handles barge-in automatically via UserStartedSpeaking
            // No additional action needed on backend
        });

        // ─── Disconnect ──────────────────────────────────────────────────────
        socket.on("disconnect", () => {
            console.log(`❌ Socket disconnected: ${socket.id}`);
            if (agentConnection) {
                agentConnection.close();
                agentConnection = null;
            }
        });
    });

    return io;
}

module.exports = { setupSocketIO };
