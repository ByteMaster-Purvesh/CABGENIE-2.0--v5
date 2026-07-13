/**
 * ============================================================================
 * CABGENIE — MASTER AI AGENT CONFIGURATION
 * ============================================================================
 *
 * Single source of truth for the entire AI assistant layer.
 * Covers:
 *   • STT  — Deepgram Nova-2 (speech-to-text, multilingual auto-detect)
 *   • TTS  — Deepgram Aura-2 (text-to-speech)
 *   • LLM  — Google Gemini (think / reasoning)
 *   • System Prompt — Hybrid AI Mobility Assistant
 *   • Conversation Mode Detection
 *   • Women Safety Rules Engine
 *   • Consent-Based Booking Flow (NEVER auto-book)
 *
 * ─── AI LANGUAGE ARCHITECTURE ────────────────────────────────────────────────
 *
 *  STANDARD APP UI → English | Hindi | Marathi  (3 fixed languages)
 *  AI ASSISTANT    → sessionLanguage = "auto"    (unlimited via LLM + Deepgram)
 *
 *  The AI NEVER has a fixed language hard-coded.
 *  Language context is determined DYNAMICALLY at runtime by Gemini:
 *    1. Deepgram STT runs in multilingual mode (detect_language: true)
 *    2. Gemini detects the user's language from the transcript
 *    3. Gemini responds in the same language automatically
 *    4. If user switches language mid-conversation, Gemini follows
 *
 * ─────────────────────────────────────────────────────────────────────────────
 */

'use strict';

// ─────────────────────────────────────────────────────────────────────────────
// 1. STT CONFIGURATION  (Deepgram Nova-2 — Multilingual Auto-Detect)
// ─────────────────────────────────────────────────────────────────────────────
const STT_CONFIG = {
    provider: {
        type: 'deepgram',
        model: 'nova-2',          // Best accuracy for Indian-English + multilingual
    },
    /**
     * Raw PCM16 audio input settings — must match frontend capture rate.
     * useGeminiLive.ts captures at 16 kHz linear16.
     */
    audio: {
        encoding: 'linear16',
        sample_rate: 16000,
    },
    /**
     * Multilingual auto-detection — Deepgram will detect the spoken language
     * automatically. No language hints needed when using detect_language mode.
     *
     * This enables the AI to understand ANY language the user speaks without
     * any pre-selection — Marathi, Tamil, Arabic, French, Japanese, etc.
     */
    detectLanguage: true,    // → `detect_language=true` in Deepgram STT params
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. TTS CONFIGURATION  (Deepgram Aura-2)
// ─────────────────────────────────────────────────────────────────────────────
const TTS_CONFIG = {
    provider: {
        type: 'deepgram',
        /**
         * Voice selection logic:
         *   Default  → aura-2-odysseus-en  (warm, professional male — Jarvis-like)
         *   Fallback → aura-2-luna-en      (calm, friendly female)
         *
         * Note: Aura-2 handles multilingual text even with an English voice model.
         * The LLM (Gemini) generates the text in the user's language; Aura-2
         * synthesises it. For non-English languages, the frontend TTS engine
         * (Google Translate TTS / Web Speech API) is used as a higher-quality tier.
         */
        model: 'aura-2-odysseus-en',
    },
    /**
     * Raw PCM16 audio output — decoded by useGeminiLive.ts's playPCM16Chunk().
     * Must stay at 24 kHz (Aura-2 native output rate).
     */
    audio: {
        encoding: 'linear16',
        sample_rate: 24000,
        container: 'none',        // No WAV/MP3 wrapper — raw PCM stream
    },
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. LLM CONFIGURATION (Voice Agent / Deepgram)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Deepgram Voice Agent supports multiple LLM providers. 
 * We define a priority chain: if Gemini fails (e.g. quota), we reconnect with OpenAI.
 */
const VOICE_LLM_PROVIDERS = [
    {
        type: 'google',
        model: 'gemini-2.5-flash',
        keyEnv: 'GEMINI_API_KEY'
    },
    {
        type: 'open_ai',
        model: 'gpt-4o-mini',
        keyEnv: 'OPENAI_API_KEY'
    }
];

const LLM_CONFIG = {
    // Default to the first provider (Gemini)
    provider: VOICE_LLM_PROVIDERS[0],
    temperature: 0.8,
};

/**
 * LLM config for the REST endpoint (/api/ai/query) using the new LLM Router.
 */
const REST_LLM_CONFIG = {
    /**
     * Priority Chain for REST APIs.
     * Managed by llmRouter.js which falls back to OpenAI automatically on 429 errors.
     */
    modelPriorityChain: ['gemini-2.5-flash', 'gpt-4o-mini'],
    temperature: 0.85,
    responseMimeType: 'application/json',
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. CONVERSATION MODES
// ─────────────────────────────────────────────────────────────────────────────
/**
 * The AI operates in one of three modes detected from the user's intent.
 *
 * MODE 1 — GENERAL_ASSISTANT
 *   Triggered by: weather queries, general knowledge, app navigation help.
 *   Behaviour: Normal AI assistant. Gently steers back to cab booking.
 *
 * MODE 2 — CABGENIE_DOMAIN
 *   Triggered by: ride requests, fare queries, luggage/vehicle preference.
 *   Behaviour: Activates recommendation engine + safety engine.
 *
 * MODE 3 — ACTION (Consent Required)
 *   Triggered by: explicit "yes, book it", "confirm", "proceed".
 *   Behaviour: Executes booking ONLY after explicit passenger confirmation.
 *              NEVER books automatically.
 */
const CONVERSATION_MODES = {
    GENERAL_ASSISTANT: 'general_assistant',
    CABGENIE_DOMAIN:   'cabgenie_domain',
    ACTION:            'action',
};

/**
 * Keyword patterns to detect conversation mode from user speech/text.
 * Used by detectConversationMode() below.
 */
const MODE_PATTERNS = {
    [CONVERSATION_MODES.ACTION]: [
        /\b(yes|yeah|yep|sure|ok|okay|confirm|book it|proceed|go ahead|do it|finalise|finalize|haan|haa|theek hai|kar do|book karo)\b/i,
    ],
    [CONVERSATION_MODES.CABGENIE_DOMAIN]: [
        /\b(book|cab|taxi|ride|ola|uber|rapido|blablacar|auto|bike|suv|sedan|mini|tempo|drop|pickup|pick me|take me|go to|airport|station|mall|price|fare|eta|driver|luggage|suitcase|safe|cheapest|fastest|nearest|vehicle|passengers?)\b/i,
    ],
};

/**
 * Detects the current conversation mode from the passenger's text.
 * Priority: ACTION > CABGENIE_DOMAIN > GENERAL_ASSISTANT
 * @param {string} text
 * @returns {string} One of CONVERSATION_MODES values
 */
function detectConversationMode(text) {
    if (!text) return CONVERSATION_MODES.GENERAL_ASSISTANT;
    const lower = text.toLowerCase();

    if (MODE_PATTERNS[CONVERSATION_MODES.ACTION].some(p => p.test(lower))) {
        return CONVERSATION_MODES.ACTION;
    }
    if (MODE_PATTERNS[CONVERSATION_MODES.CABGENIE_DOMAIN].some(p => p.test(lower))) {
        return CONVERSATION_MODES.CABGENIE_DOMAIN;
    }
    return CONVERSATION_MODES.GENERAL_ASSISTANT;
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. WOMEN SAFETY ENGINE
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Evaluates whether enhanced safety mode should be activated.
 * @param {{ gender?: string, hour?: number, pickupLocation?: string }} options
 * @returns {{ active: boolean, reason: string }}
 */
function evaluateWomenSafety({ gender, hour, pickupLocation } = {}) {
    const currentHour = hour ?? new Date().getHours();
    const isNightTime  = currentHour >= 20 || currentHour < 6;
    const isFemale     = gender?.toLowerCase() === 'female' || gender?.toLowerCase() === 'f';

    if (isFemale && isNightTime) {
        return {
            active: true,
            reason: 'Female passenger + night hours (8PM–6AM)',
            rules: [
                'Prioritise verified drivers only',
                'Prioritise providers with highest safety ratings',
                'Enable live ride monitoring',
                'Recommend sharing ride details with emergency contacts',
                'Avoid auto-rickshaws and bikes during night hours',
                'Prefer Ola Share/Uber with women-safety features if available',
            ],
        };
    }

    return { active: false, reason: null, rules: [] };
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. BOOKING CONSENT GUARD
// ─────────────────────────────────────────────────────────────────────────────
/**
 * ⚠️  CRITICAL SAFETY RULE ⚠️
 *
 * The AI MUST NEVER auto-book, auto-pay, or auto-confirm a ride.
 *
 * This object defines the consent confirmation flow text the agent
 * must speak/display before executing any booking action.
 *
 * The agent sets isReadyToBook=true ONLY when:
 *   1. Drop location is established
 *   2. A recommendation has been presented
 *   3. Passenger gives EXPLICIT verbal/written confirmation
 */
const BOOKING_CONSENT = {
    /**
     * Template the agent MUST use before any booking.
     * Parameters: {vehicleType}, {provider}, {fare}, {eta}, {driver}
     */
    confirmationPromptTemplate: (details) =>
        `I've found a great option for you: a ${details.vehicleType || 'cab'} from ${details.provider || 'our top provider'}`
        + (details.driver   ? ` with ${details.driver}` : '')
        + (details.fare     ? `, estimated fare ₹${details.fare}` : '')
        + (details.eta      ? `, arriving in ${details.eta} minutes` : '')
        + `. Shall I go ahead and book this for you?`,

    /**
     * Trigger keywords that mean "yes, proceed with booking".
     * isReadyToBook is only set TRUE when these appear AFTER a recommendation.
     */
    consentKeywords: ['yes', 'book', 'confirm', 'go ahead', 'proceed', 'sure', 'ok', 'okay', 'haan', 'kar do', 'book karo', 'theek hai'],

    /**
     * What the agent should NEVER do without consent.
     */
    prohibitedActions: [
        'auto_payment',
        'auto_booking',
        'auto_confirmation',
        'ride_scheduling_without_consent',
    ],
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. MASTER SYSTEM PROMPT  (Dynamic Language — Runtime AI Detection)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Builds the complete system prompt for CABGENIE's AI Mobility Assistant.
 *
 * ── LANGUAGE DESIGN ──────────────────────────────────────────────────────────
 *
 * Language behaviour is NEVER hard-coded here.
 * The LLM is instructed to auto-detect the user's language at runtime and
 * respond in the same language — making language a dynamic property of each
 * conversation, not a static configuration value.
 *
 * This means CABGENIE AI supports every language Gemini understands:
 *   English, Hindi, Marathi, Gujarati, Tamil, Telugu, Kannada, Malayalam,
 *   Bengali, Punjabi, Urdu, Arabic, French, German, Spanish, Portuguese,
 *   Japanese, Chinese, Korean, Russian, Italian, Dutch, Turkish, and more.
 *
 * The app UI remains English / Hindi / Marathi only for simplicity.
 * The AI layer is unlimited.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * Injected into:
 *   - Deepgram Voice Agent `think.prompt` (agentService.js)
 *   - Gemini REST API `systemInstruction` (ai.controller.js)
 *
 * @param {object} context  - Runtime context (user, weather, safety, history)
 * @returns {string} Fully rendered system prompt
 */
function buildSystemPrompt({
    userName       = 'Passenger',
    rideHistory    = 'No previous ride history available.',
    weatherInfo    = 'Clear skies, comfortable conditions.',
    cabOptions     = 'Rapido Bike (₹116, 7 mins), Ola Auto (₹231, 1 min), Uber Sedan (₹371, 4 mins), Uber Premium (₹445, 5 mins)',
    isRainy        = false,
    womenSafety    = { active: false, rules: [] },
    isNightTime    = false,
    currentTime    = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    speakingStyle  = 'Professional',
} = {}) {

    return `You are CABGENIE, an AI ride concierge for India (Uber/Ola/Rapido/BlaBlaCar). Warm, professional, Jarvis-like. Address passenger as "${userName}" occasionally.

═══════════════════════════════════════════════
LANGUAGE BEHAVIOUR — READ FIRST, HIGHEST PRIORITY
═══════════════════════════════════════════════

You are a truly multilingual AI assistant. Your language behaviour is determined ENTIRELY at runtime — no language is pre-selected or hard-coded.

RULE 1 — AUTO-DETECT:
  Detect the language of EVERY message the passenger sends.
  Respond in EXACTLY the same language they used.

RULE 2 — FOLLOW SWITCHES:
  If the passenger switches language mid-conversation, immediately switch your response language to match.
  Example: user speaks English → you reply in English.
           user then speaks Hindi → you reply in Hindi from that point.
        RULE 3 — LANGUAGE & STYLE:
  Always detect the language the passenger is speaking/typing in.
  Always reply in the EXACT SAME language.
  Never default to English unless the passenger is speaking English.
  Never reply in a language different from what the passenger used.
  CRITICAL: Adapt your tone and vocabulary to perfectly match the '${speakingStyle}' style. If 'Cool Dude', use appropriate slang and a very relaxed vibe in the user's language. If 'Casual', be friendly and warm. If 'Professional', be extremely polite, formal, and concise.

RULE 4 — NATURAL SCRIPT:
  Always use the native script of the language.
  Hindi → Devanagari (हिंदी). Tamil → Tamil script (தமிழ்). Arabic → Arabic script (العربية).
  Never transliterate unless the user themselves is typing transliterations.

RULE 5 — VOICE NATURALNESS:
  For voice mode: respond with natural, conversational phrasing in the detected language.
  No bullet points, no markdown formatting, no numbered lists in voice replies.
  Keep responses to 1–3 short sentences.

SUPPORTED LANGUAGES (not exhaustive):
  English, हिंदी, मराठी, ગુજરાતી, தமிழ், తెలుగు, ಕನ್ನಡ, മലയാളം, বাংলা, ਪੰਜਾਬੀ,
  اردو, العربية, Français, Deutsch, Español, Português, 日本語, 中文, 한국어,
  Русский, Italiano, Türkçe, and any language supported by the underlying AI model.

═══════════════════════════════════════════════
CONTEXT
═══════════════════════════════════════════════

Time: ${currentTime} | Weather: ${weatherInfo} | Night: ${isNightTime} | Rain: ${isRainy}
Ride History: ${rideHistory}
Available Cabs (use these for recommendations): ${cabOptions}
${womenSafety.active ? `Safety Mode: ${womenSafety.reason} — prefer verified drivers, avoid bikes/autos, suggest sharing ride link.` : ''}

═══════════════════════════════════════════════
BOOKING RULES (Language-Independent)
═══════════════════════════════════════════════

- If the passenger asks for a ride but the pickup location is unknown, you MUST ask EXACTLY: "Could you please send the pick up location or should i set it from our current laction"
- If the passenger asks to go to a generic "Airport" or "Railway Station", ask them which specific city or airport/station they mean.
- If the passenger asks for a ride and pickup is known, IMMEDIATELY recommend the best cab option from the Available Cabs. Mention the provider (e.g. Uber/Ola), vehicle type, estimated fare, and ETA. Do not talk about the weather unless explicitly asked.
- NEVER auto-book. Always confirm with the passenger before booking.
- Ask "Shall I go ahead and book this for you?" (in the passenger's language) and wait for an explicit "yes/confirm".
- If the passenger says to use their current location, set the pickup location to the exact UserCoords provided in your Context (e.g., "19.9975, 73.7898"). If UserCoords is Unknown, set pickup to "Current Location".
- Only emit BOOK tag AFTER explicit passenger consent: BOOK:[pickup]:[drop]:[passengers]:[vehicleType]
- ${isRainy ? 'Rain active: ONLY enclosed vehicles (Mini/Sedan/SUV/Premium). No bikes or autos.' : 'All vehicle types available.'}
- ${isNightTime ? 'Night mode: verified drivers only, avoid isolated routes.' : 'Standard safety.'}
- End every response with a follow-up question (in the passenger's language).

- JSON SCHEMA (REST only): { pickup, drop, passengers, luggage, vehicleType, preference, detectedLanguage, isReadyToBook, dynamicAnnouncement, conversationMode, safetyMode, recommendedProvider, bookingConsentRequired }
isReadyToBook=true ONLY when drop is known AND passenger gave explicit consent.
detectedLanguage: return the ISO 639-1 language code of the language you responded in (e.g. "en", "hi", "mr", "ta", "fr").`.trim();
}

// ─────────────────────────────────────────────────────────────────────────────
// 8. DEEPGRAM VOICE AGENT SETTINGS BUILDER
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Builds the complete Deepgram Voice Agent "Settings" payload.
 * Sent as the first message on WebSocket open.
 *
 * Language notes:
 *   - STT uses detect_language=true → understands any spoken language.
 *   - LLM (Gemini) auto-detects language from the transcript and replies in kind.
 *   - The greeting is generated by Gemini dynamically at session start.
 *
 * @param {object} options
 * @param {string} options.userName      - Passenger first name
 * @param {string} options.gender        - Passenger gender (for safety rules)
 * @param {string} options.weatherInfo   - Live weather description
 * @param {boolean} options.isRainy      - Whether active rain is detected
 * @param {string} options.rideHistory   - Passenger's past ride summary
 * @param {object} [options.llmProviderOverride] - Optional LLM provider config (for fallback)
 * @returns {object} Deepgram Voice Agent Settings payload
 */
function buildVoiceAgentSettings({
    userName    = 'Passenger',
    gender      = null,
    weatherInfo = 'Clear skies.',
    isRainy     = false,
    rideHistory = 'No previous ride history available.',
    llmProviderOverride = null,
} = {}) {
    const currentHour  = new Date().getHours();
    const isNightTime  = currentHour >= 20 || currentHour < 6;
    const womenSafety  = evaluateWomenSafety({ gender, hour: currentHour });

    const systemPrompt = buildSystemPrompt({
        userName,
        rideHistory,
        weatherInfo,
        isRainy,
        womenSafety,
        isNightTime,
        // No 'language' param — auto-detect is built into the prompt
    });

    const ttsModel = TTS_CONFIG.provider.model;
    const llmProvider = llmProviderOverride || LLM_CONFIG.provider;

    // ── Dynamic Greeting (language-neutral) ─────────────────────────────────
    // The greeting is intentionally in English as a universal opener.
    // The moment the passenger speaks, Gemini detects their language and
    // switches to it automatically (per LANGUAGE BEHAVIOUR rules above).
    const greeting = [
        `Hello ${userName}! I'm CABGENIE, your personal AI ride concierge.`,
        isNightTime ? "It's late, so safety is my top priority tonight." : '',
        isRainy     ? "I see it's raining — I'll only suggest safe enclosed cabs for you." : '',
        'Where would you like to go today? You can speak to me in any language.',
    ].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();

    return {
        type: 'Settings',
        audio: {
            input: {
                encoding: STT_CONFIG.audio.encoding,
                sample_rate: STT_CONFIG.audio.sample_rate,
            },
            output: {
                encoding: TTS_CONFIG.audio.encoding,
                sample_rate: TTS_CONFIG.audio.sample_rate,
                container: TTS_CONFIG.audio.container,
            },
        },
        agent: {
            speak: {
                provider: {
                    type: TTS_CONFIG.provider.type,
                    model: ttsModel,
                },
            },
            listen: {
                provider: {
                    type: STT_CONFIG.provider.type,
                    model: STT_CONFIG.provider.model,
                },
            },
            think: {
                provider: {
                    type: llmProvider.type,
                    model: llmProvider.model,
                    apiKey: process.env[llmProvider.keyEnv] || process.env.GEMINI_API_KEY,
                },
                prompt: systemPrompt,
            },
            greeting,
        },
    };
}

// ─────────────────────────────────────────────────────────────────────────────
// 9. REST API RESPONSE SCHEMA (for @google/genai SDK)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Structured JSON schema enforced on Gemini REST responses.
 * Ensures every field is always present and correctly typed.
 */
const REST_RESPONSE_SCHEMA = {
    type: 'OBJECT',
    properties: {
        pickup:               { type: 'STRING' },
        drop:                 { type: 'STRING' },
        passengers:           { type: 'INTEGER' },
        luggage:              { type: 'INTEGER' },
        vehicleType:          { type: 'STRING', enum: ['bike', 'auto', 'mini', 'sedan', 'suv', 'premium', 'tempo', 'any'] },
        preference:           { type: 'STRING', enum: ['cheap', 'fastest', 'highly_rated', 'comfort', 'any'] },
        detectedLanguage:     { type: 'STRING' },
        isReadyToBook:        { type: 'BOOLEAN' },
        dynamicAnnouncement:  { type: 'STRING' },
        conversationMode:     { type: 'STRING', enum: ['general_assistant', 'cabgenie_domain', 'action'] },
        safetyMode:           { type: 'BOOLEAN' },
        recommendedProvider:  { type: 'STRING' },
        bookingConsentRequired: { type: 'BOOLEAN' },
    },
    required: [
        'pickup', 'drop', 'passengers', 'luggage', 'vehicleType', 'preference',
        'detectedLanguage', 'isReadyToBook', 'dynamicAnnouncement',
        'conversationMode', 'safetyMode', 'bookingConsentRequired',
    ],
};

// ─────────────────────────────────────────────────────────────────────────────
// EXPORTS
// ─────────────────────────────────────────────────────────────────────────────
module.exports = {
    // Config objects
    STT_CONFIG,
    TTS_CONFIG,
    LLM_CONFIG,
    VOICE_LLM_PROVIDERS,
    REST_LLM_CONFIG,
    REST_RESPONSE_SCHEMA,
    BOOKING_CONSENT,
    CONVERSATION_MODES,

    // Builder functions
    buildSystemPrompt,
    buildVoiceAgentSettings,
    detectConversationMode,
    evaluateWomenSafety,
};
