const WebSocket = require("ws");

/**
 * Creates a Deepgram live transcription stream using raw WebSocket.
 * Frontend sends: PCM16 audio at 16kHz (Int16Array) → encoding=linear16 + sample_rate=16000
 *
 * ─── REQUEST GATING (prevents Gemini quota explosion) ────────────────────────
 * Deepgram can emit multiple events for the same sentence:
 *   is_final=true  → primary final result
 *   speech_final   → sometimes sent separately
 *   utterance_end  → stream silence marker (not a transcript)
 *
 * Guards applied (IN ORDER):
 *   1. is_final === true only                — drops ALL interim results
 *   2. Min length < 5 chars                  — drops noise ("hm", "uh", "ok")
 *   3. 10-second fingerprint lock            — blocks Deepgram replay/duplicate finals
 *   4. isSpeaking gate                       — drops mic audio heard during AI TTS
 * ─────────────────────────────────────────────────────────────────────────────
 */
function createRecognizeStream(onData, onError) {
    const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;

    if (!DEEPGRAM_API_KEY) {
        console.error("❌ DEEPGRAM_API_KEY is not set in .env!");
        onError(new Error("DEEPGRAM_API_KEY missing"));
        return null;
    }

    const params = new URLSearchParams({
        model: "nova-2",
        // ── MULTILINGUAL AUTO-DETECT ──────────────────────────────────────────
        // detect_language=true lets Deepgram Nova-2 automatically identify
        // the spoken language per utterance. Supports 30+ languages including
        // all Indian languages, Arabic, French, Japanese, Chinese, Spanish, etc.
        // This replaces the previous hardcoded 'en-US' lock.
        detect_language: "true",
        smart_format: "true",
        interim_results: "true",    // we receive but DISCARD interim below
        utterance_end_ms: "1500",   // tell Deepgram to emit utterance_end after 1.5s silence
        encoding: "linear16",
        sample_rate: "16000",
        channels: "1",
    });

    const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?${params.toString()}`,
        {
            headers: {
                Authorization: `Token ${DEEPGRAM_API_KEY}`,
            },
        }
    );

    // ── 10-second transcript fingerprint lock ─────────────────────────────────
    // Deepgram sometimes re-emits the same transcript text for:
    //   • speech_final events
    //   • utterance_end triggered re-sends
    //   • network replay packets
    // We lock out re-processing of identical text for 10 seconds.
    let lastProcessedText = "";
    let lastProcessedTime = 0;
    const FINGERPRINT_LOCK_MS = 10_000; // 10 seconds

    // ── TTS speaking guard ────────────────────────────────────────────────────
    // When the AI is speaking (TTS playing), the microphone may pick up the
    // speaker audio and feed it back to Deepgram, creating a feedback loop.
    // The external isSpeaking flag is set via pauseListening() / resumeListening().
    let isSpeaking = false;

    ws.on("open", () => {
        console.log("🎤 Deepgram WebSocket connection opened");
    });

    ws.on("close", (code, reason) => {
        console.log(`❌ Deepgram WebSocket closed. Code: ${code}, Reason: ${reason}`);
    });

    ws.on("error", (error) => {
        console.error("❌ Deepgram WebSocket error:", error.message);
        onError(error);
    });

    ws.on("message", (data) => {
        try {
            const msg = JSON.parse(data.toString());

            // ── GUARD 0: TTS feedback loop prevention ─────────────────────────
            // If the AI is currently speaking via TTS, ignore ALL mic input.
            if (isSpeaking) {
                console.log("🔇 [STT] Dropped transcript — AI is speaking (TTS feedback guard)");
                return;
            }

            // Handle utterance_end (silence marker) — we only use this for logging
            if (msg.type === "UtteranceEnd") {
                console.log("🔕 [STT] UtteranceEnd received — silence detected");
                return;
            }

            // ── GUARD 1: Only process Results messages ────────────────────────
            if (msg.type !== "Results") return;

            const transcript = msg.channel?.alternatives?.[0]?.transcript;
            const isFinal    = msg.is_final;

            // ── GUARD 2: is_final ONLY — drop ALL interim transcripts ─────────
            // This eliminates 90%+ of duplicate Gemini calls.
            if (!isFinal) return;

            // ── GUARD 3: Minimum length — ignore noise < 5 chars ─────────────
            if (!transcript || transcript.trim().length < 5) return;

            const cleanText = transcript.trim();
            const now       = Date.now();

            // ── GUARD 4: 10-second fingerprint lock ───────────────────────────
            // Prevents re-processing the same sentence within 10 seconds,
            // even if Deepgram re-emits it (speech_final, replay, utterance_end).
            if (
                cleanText === lastProcessedText &&
                now - lastProcessedTime < FINGERPRINT_LOCK_MS
            ) {
                console.log(`🔒 [STT] Fingerprint lock: skipping duplicate "${cleanText.substring(0, 50)}" (${((now - lastProcessedTime) / 1000).toFixed(1)}s ago)`);
                return;
            }

            // ── All guards passed — forward to agent ──────────────────────────
            lastProcessedText = cleanText;
            lastProcessedTime = now;

            console.log(`📝 [STT] FINAL transcript accepted: "${cleanText}"`);
            console.log(`🚨 GEMINI REQUEST GATED: "${cleanText}" at ${new Date().toISOString()}`);

            onData({
                results: [
                    {
                        isFinal: true,
                        alternatives: [{ transcript: cleanText }],
                    },
                ],
            });
        } catch (err) {
            console.error("Transcript parse error:", err);
        }
    });

    return {
        write: (audioChunk) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(audioChunk);
            } else {
                console.warn(`⚠️ Cannot send audio - WebSocket state: ${ws.readyState}`);
            }
        },

        end: () => {
            if (ws.readyState === WebSocket.OPEN) {
                // Send empty bytes to flush remaining audio, then close
                ws.send(new Uint8Array(0));
                setTimeout(() => ws.close(), 500);
            }
        },

        // ── TTS feedback loop control ─────────────────────────────────────────
        // Call pauseListening() when AI starts speaking, resumeListening() when done.
        pauseListening: () => {
            isSpeaking = true;
            console.log("🔇 [STT] Paused — AI is speaking");
        },

        resumeListening: () => {
            isSpeaking = false;
            console.log("🎤 [STT] Resumed — AI finished speaking");
        },

        get writable() {
            return ws.readyState === WebSocket.OPEN;
        },
    };
}

module.exports = {
    createRecognizeStream,
};