'use strict';

/**
 * ============================================================================
 * CABGENIE — DEEPGRAM VOICE AGENT SERVICE
 * ============================================================================
 *
 * Architecture:
 *   Browser Mic (PCM16 @ 16 kHz)
 *     → socket.emit('audio-chunk')
 *       → Deepgram Voice Agent (Nova-2 STT → Gemini LLM → Aura-2 TTS)
 *     → socket.emit('ai-audio-chunk')  [raw PCM16 @ 24 kHz]
 *   Browser Speaker ← decode & play
 *
 * All AI configuration (prompt, STT, TTS, LLM, safety rules) lives in:
 *   config/agentConfig.js
 * ============================================================================
 */

// ── ws: lazy-load to prevent crash if not installed ──────────────────────────
let WebSocket;
try {
    WebSocket = require('ws');
} catch (e) {
    console.warn("⚠️  'ws' package not found. Deepgram Voice Agent is disabled.");
    console.warn("    Fix: npm install ws   (then restart the backend server)");
}

// ── Master agent configuration ────────────────────────────────────────────────
const {
    buildVoiceAgentSettings,
    detectConversationMode,
    BOOKING_CONSENT,
} = require('../config/agentConfig');

// ─────────────────────────────────────────────────────────────────────────────
// createAgentConnection
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Opens a Deepgram Voice Agent WebSocket for a single passenger session.
 * Handles the full STT → LLM → TTS pipeline.
 *
 * @param {object}   options
 * @param {string}   options.userName          - Passenger first name
 * @param {string}   [options.gender]          - Passenger gender (for safety rules)
 * @param {string}   [options.weatherInfo]     - Live weather description
 * @param {boolean}  [options.isRainy]         - Rain active flag
 * @param {string}   [options.rideHistory]     - Past ride summary for personalisation
 * @param {function} options.onAudio           - Raw PCM16 Buffer from Aura-2 TTS
 * @param {function} options.onTranscript      - Final user speech text
 * @param {function} options.onAgentText       - Agent response text chunk
 * @param {function} options.onBookingReady    - { pickup, drop, passengers, vehicleType }
 * @param {function} options.onConversationMode- Current mode: general_assistant | cabgenie_domain | action
 * @param {function} options.onError           - Error handler
 * @param {function} options.onClose           - Close handler
 * @returns {object|null} Agent connection interface or null on failure
 */
function createAgentConnection({
    userName           = 'Passenger',
    gender             = null,
    weatherInfo        = 'Clear skies.',
    isRainy            = false,
    rideHistory        = 'No previous ride history available.',
    onAudio,
    onTranscript,
    onAgentText,
    onBookingReady,
    onConversationMode,
    onAgentStartedSpeaking,   // fired when AI TTS begins (pause mic)
    onAgentAudioDone,         // fired when AI TTS ends (resume mic)
    onError,
    onClose,
}) {
    // ── Guard: ws not installed ───────────────────────────────────────────────
    if (!WebSocket) {
        const err = new Error("'ws' package not installed. Deepgram Voice Agent unavailable. Run: npm install ws");
        console.error('❌', err.message);
        onError?.(err);
        return null;
    }

    // ── Guard: API key ────────────────────────────────────────────────────────
    const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;
    if (!DEEPGRAM_API_KEY) {
        const err = new Error('DEEPGRAM_API_KEY is not set in .env');
        console.error('❌', err.message);
        onError?.(err);
        return null;
    }

    const { VOICE_LLM_PROVIDERS } = require('../config/agentConfig');
    
    let ws = null;
    let currentProviderIndex = 0;
    
    let settingsApplied = false;
    let audioBuffer = [];             // Buffer PCM chunks until settings handshake completes
    let lastUserText = '';            // Track latest user speech for mode detection
    let awaitingConsent = false;      // True after AI presents a recommendation
    let agentIsSpeaking = false;      // True while Aura-2 TTS is playing (blocks audio forwarding)

    // ── Request-gating (debounce + cooldown + duplicate protection) ────────────────
    const DEBOUNCE_MS  = 3000;  // wait 3s after last word before sending (catches run-on sentences)
    const COOLDOWN_MS  = 15000; // 15s minimum between LLM calls (safe for 5 RPM free tier)
    let debounceTimer       = null;
    let lastLLMCallTime     = 0;
    let lastSentTranscript  = '';

    /**
     * Returns true if it is safe to forward this transcript to the LLM.
     */
    function canSendToLLM(text) {
        if (!text || text.trim().length < 5) return false;
        if (text === lastSentTranscript)      return false;
        const elapsed = Date.now() - lastLLMCallTime;
        if (elapsed < COOLDOWN_MS) {
            console.warn(`⏳ [Agent] LLM cooldown: ${((COOLDOWN_MS - elapsed) / 1000).toFixed(1)}s remaining. Skipping "${text.substring(0, 40)}…"`);
            return false;
        }
        return true;
    }

    // ── WebSocket connection wrapper (handles fallback) ──────────────────────
    function connect() {
        const providerOverride = VOICE_LLM_PROVIDERS[currentProviderIndex];
        const agentSettings = buildVoiceAgentSettings({
            userName,
            gender,
            weatherInfo,
            isRainy,
            rideHistory,
            llmProviderOverride: providerOverride
        });

        console.log(`🤖 Building Voice Agent for "${userName}" | LLM: ${providerOverride.model}`);

        ws = new WebSocket('wss://agent.deepgram.com/agent', {
            headers: { Authorization: `Token ${DEEPGRAM_API_KEY}` },
        });

        ws.on('open', () => {
            console.log('🔌 Deepgram Voice Agent WebSocket opened');
            ws.send(JSON.stringify(agentSettings));
            console.log(`📤 Sent agent settings (STT: Nova-2 | TTS: Aura-2 | LLM: ${providerOverride.model})`);
        });



    // ── WebSocket messages ────────────────────────────────────────────────────
    ws.on('message', (data, isBinary) => {
        if (isBinary) {
            // Raw PCM16 audio from Aura-2 TTS — forward directly to frontend
            onAudio?.(data);
            return;
        }

        try {
            const event = JSON.parse(data.toString());

            switch (event.type) {

                // ── Settings confirmed — flush buffered audio ─────────────────
                case 'SettingsApplied':
                    settingsApplied = true;
                    console.log('✅ Agent settings applied — pipeline ready');
                    if (audioBuffer.length > 0) {
                        audioBuffer.forEach(chunk => {
                            if (ws.readyState === WebSocket.OPEN) ws.send(chunk);
                        });
                        audioBuffer = [];
                    }
                    break;

                // ── User or Agent speech text ─────────────────────────────────
                case 'ConversationText':
                    if (event.role === 'user') {
                        const userText = event.content || '';
                        lastUserText = userText;
                        console.log(`👤 User said: "${userText}"`);

                        // Detect and emit conversation mode (UI-only, no rate-limit needed)
                        const mode = detectConversationMode(userText);
                        onConversationMode?.(mode);

                        // ── Debounce gate: emit transcript → LLM only after 1.8s silence ──
                        // Clears and resets every time a new ConversationText arrives, so
                        // rapid-fire partial messages collapse into a single forwarded event.
                        if (debounceTimer) clearTimeout(debounceTimer);
                        debounceTimer = setTimeout(() => {
                            if (!canSendToLLM(userText)) return;
                            lastSentTranscript = userText;
                            lastLLMCallTime    = Date.now();
                            // 🚨 GEMINI REQUEST LOGGER — every real LLM call appears here
                            console.log('🚨 GEMINI REQUEST:', {
                                text:  userText.substring(0, 80),
                                time:  new Date().toISOString(),
                                stack: new Error().stack.split('\n').slice(1, 4).join(' | '),
                            });
                            console.log(`✅ [Agent] Forwarding to LLM: "${userText.substring(0, 60)}"`);
                            onTranscript?.(userText);
                        }, DEBOUNCE_MS);

                    } else if (event.role === 'assistant') {
                        const rawContent = event.content || '';
                        console.log(`🤖 Agent said: "${rawContent.substring(0, 120)}..."`);

                        // ── Consent-Based Booking Parser ──────────────────────
                        // Format the agent MUST use in its response to trigger booking:
                        // BOOK:[pickup]:[drop]:[passengers]:[vehicleType]
                        // This ONLY fires when the agent has confirmed consent.
                        const bookMatch = rawContent.match(
                            /BOOK:([^:]*):([^:]*):([\d]+):([\w]+)/i
                        );

                        if (bookMatch) {
                            const bookingDetails = {
                                pickup:      bookMatch[1].trim(),
                                drop:        bookMatch[2].trim(),
                                passengers:  parseInt(bookMatch[3], 10) || 1,
                                vehicleType: bookMatch[4].trim().toLowerCase(),
                            };

                            // Enforce consent guard — only emit if we were awaiting consent
                            if (awaitingConsent) {
                                console.log(`🚕 Booking confirmed: ${bookingDetails.pickup} → ${bookingDetails.drop}`);
                                onBookingReady?.(bookingDetails);
                                awaitingConsent = false;
                            } else {
                                console.warn('⚠️  BOOK tag detected but consent was not awaited — ignoring (safety guard)');
                            }
                        }

                        // ── Detect if agent is presenting a recommendation ────
                        // Mark awaitingConsent so the next user "yes" is valid
                        const consentPhrases = [
                            'shall i go ahead and book',
                            'would you like me to book',
                            'should i book this',
                            'confirm this booking',
                            'want me to book',
                        ];
                        if (consentPhrases.some(p => rawContent.toLowerCase().includes(p))) {
                            awaitingConsent = true;
                            console.log('⏳ Agent presented recommendation — awaiting passenger consent');
                        }

                        // Strip BOOK tag before sending text to UI
                        const cleanText = rawContent.replace(/BOOK:[^\s]*/gi, '').trim();
                        if (cleanText) onAgentText?.(cleanText);
                    }
                    break;

                // ── Barge-in: user spoke while agent was talking ──────────────
                case 'UserStartedSpeaking':
                    console.log('🎤 Barge-in: user interrupted agent');
                    break;

                case 'AgentStartedSpeaking':
                    agentIsSpeaking = true;
                    console.log('🔊 Agent started speaking (TTS active — mic gated)');
                    onAgentStartedSpeaking?.();
                    break;

                case 'AgentAudioDone':
                    agentIsSpeaking = false;
                    console.log('🔇 Agent audio complete (TTS done — mic resumed)');
                    onAgentAudioDone?.();
                    break;

                // ── Errors ────────────────────────────────────────────────────
                case 'Error':
                    console.error('❌ Deepgram agent error:', event.message);
                    
                    // Fallback logic for LLM Quota / 429 / 503 Unavailable
                    const isQuotaOrOverload = ['429', 'quota', 'rate limit', '503', 'UNAVAILABLE', 'high demand']
                        .some(term => event.message.includes(term));
                        
                    if (isQuotaOrOverload) {
                        if (currentProviderIndex < VOICE_LLM_PROVIDERS.length - 1) {
                            currentProviderIndex++;
                            console.warn(`⚠️ Deepgram LLM Failed. Reconnecting with fallback provider: ${VOICE_LLM_PROVIDERS[currentProviderIndex].model}`);
                            settingsApplied = false;
                            if (ws.readyState === WebSocket.OPEN) ws.close();
                            connect(); // Attempt reconnect with next provider
                            return; // Stop processing further so we don't fire onError
                        }
                    }
                    
                    onError?.(new Error(event.message));
                    break;

                default:
                    if (event.type) console.log('📨 Agent event:', event.type);
            }
        } catch (err) {
            console.error('Agent message parse error:', err.message);
        }
    });

        ws.on('error', (err) => {
            console.error('❌ Voice Agent WebSocket error:', err.message);
            onError?.(err);
        });

        ws.on('close', (code, reason) => {
            // Reconnecting triggers close but we don't want to alert frontend if it's intentional
            if (code !== 1000 && !settingsApplied) return;
            console.log(`🔌 Voice Agent closed. Code: ${code}, Reason: ${reason?.toString() || 'none'}`);
            if (debounceTimer) clearTimeout(debounceTimer);
            settingsApplied = false;
            awaitingConsent = false;
            onClose?.();
        });
    }

    // Start initial connection
    connect();

    // ── Public interface ──────────────────────────────────────────────────────
    return {
        /**
         * Stream raw PCM16 mic audio from the frontend to the agent.
         * Blocks audio if the agent is currently speaking (TTS feedback guard).
         * @param {Buffer|ArrayBuffer} chunk
         */
        sendAudio(chunk) {
            // ── TTS Feedback Guard ──
            // If Aura-2 TTS is playing, do NOT forward mic audio.
            // This prevents the agent from hearing its own voice.
            if (agentIsSpeaking) return;

            if (!settingsApplied) {
                audioBuffer.push(chunk);
                return;
            }
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(chunk);
            } else {
                console.warn('⚠️  Cannot send audio — WebSocket not open');
            }
        },

        /**
         * Pause STT processing (called when agent starts speaking).
         * In Voice Agent mode, this blocks audio forwarding to prevent feedback.
         */
        pauseSTT() {
            agentIsSpeaking = true;
            console.log('🔇 [Agent] STT paused — agent is speaking');
        },

        /**
         * Resume STT processing (called when agent finishes speaking).
         */
        resumeSTT() {
            agentIsSpeaking = false;
            console.log('🎤 [Agent] STT resumed — mic re-opened');
        },

        /**
         * Inject a typed text message into the voice agent pipeline.
         * @param {string} text
         */
        sendText(text) {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ type: 'InjectAgentMessage', message: text }));
            }
        },

        /**
         * Gracefully close the agent session.
         */
        close() {
            if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
                ws.close();
            }
        },

        get isReady() {
            return ws.readyState === WebSocket.OPEN && settingsApplied;
        },
    };
}

module.exports = { createAgentConnection };
