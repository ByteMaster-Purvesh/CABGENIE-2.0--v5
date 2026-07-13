'use strict';

/**
 * ============================================================================
 * CABGENIE — AI CONTROLLER
 * ============================================================================
 *
 * REST endpoints powering the CABGENIE AI assistant over HTTP.
 * (Used by the text/chat interface in AIHome.tsx via /api/ai/query)
 *
 * All prompt engineering, safety rules, and schema definitions live in:
 *   config/agentConfig.js
 *
 * Routes:
 *   POST /api/ai/query    → parseUserQuery   (main chat + booking intent)
 *   POST /api/ai/announce → generateCabAnnouncement (booking screen voice summary)
 * ============================================================================
 */

const User    = require('../model/user.model');
const Booking = require('../model/booking.model');
const llmRouter = require('../services/llmRouter');

const {
    buildSystemPrompt,
    REST_LLM_CONFIG,
    REST_RESPONSE_SCHEMA,
    evaluateWomenSafety,
    detectConversationMode,
    BOOKING_CONSENT,
} = require('../config/agentConfig');

// ─────────────────────────────────────────────────────────────────────────────
// BACKEND RATE LIMITER — enforces Gemini Free Tier limits
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Gemini Free Tier limits (as shown in Google AI Studio):
 *   - 5 RPM  (requests per minute)
 *   - 20 RPD (requests per day)  ← CRITICAL
 *   - 300K TPM (tokens per minute)
 *
 * Strategy:
 *   1. Global daily counter — hard stop at MAX_DAILY_REQUESTS (conservatively 15)
 *   2. Per-IP interval — minimum 8s between calls (conservative for 5 RPM)
 *   3. Gemini request logger — every call is logged with timestamp
 */
const MAX_DAILY_REQUESTS = 15;  // keep 5 in reserve for errors/retries
const RATE_LIMIT_MS      = 15000; // 15s between calls — safe for 5 RPM (= 1 per 12s max)

const ipLastCallMap = new Map(); // { ip → lastCallTimestamp }

// Daily counter — resets at midnight local time
let dailyRequestCount = 0;
let dailyResetDate    = new Date().toDateString();

function checkDailyReset() {
    const today = new Date().toDateString();
    if (today !== dailyResetDate) {
        dailyRequestCount = 0;
        dailyResetDate    = today;
        console.log('🔄 [RateLimit] Daily request counter reset for new day');
    }
}

function msUntilMidnight() {
    const now   = new Date();
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    return midnight - now;
}

const checkRateLimit = (req, res) => {
    checkDailyReset();

    const ip      = req.ip || req.socket?.remoteAddress || 'unknown';
    const now     = Date.now();
    const last    = ipLastCallMap.get(ip) || 0;
    const elapsed = now - last;

    // ── Guard 1: Daily request limit (20 RPD free tier) ──────────────────────
    if (dailyRequestCount >= MAX_DAILY_REQUESTS) {
        const msLeft = msUntilMidnight();
        const hoursLeft = (msLeft / 3_600_000).toFixed(1);
        console.error(`🚫 [RateLimit] DAILY LIMIT REACHED (${dailyRequestCount}/${MAX_DAILY_REQUESTS}). Resets in ${hoursLeft}h`);
        res.status(429).json({
            success: false,
            retryAfterSeconds: Math.ceil(msLeft / 1000),
            message: `Daily Gemini quota reached (${MAX_DAILY_REQUESTS} requests). Resets in ${hoursLeft} hours.`,
            data: {
                dynamicAnnouncement: `I've reached my daily AI limit. I'll be fully available again in about ${hoursLeft} hours!`,
                isReadyToBook: false,
                bookingConsentRequired: true,
                conversationMode: 'general_assistant',
                safetyMode: false,
                pickup: '', drop: '', passengers: 1,
                vehicleType: 'any', preference: 'any', detectedLanguage: 'en',
                recommendedProvider: '',
            },
        });
        return true;
    }

    // ── Guard 2: Per-IP interval throttle (5 RPM = max 1 per 12s, we use 8s) ─
    if (elapsed < RATE_LIMIT_MS) {
        const retryAfterSec = ((RATE_LIMIT_MS - elapsed) / 1000).toFixed(1);
        console.warn(`🚦 [RateLimit] IP ${ip} throttled — retry in ${retryAfterSec}s`);
        res.status(429).json({
            success: false,
            retryAfterSeconds: parseFloat(retryAfterSec),
            data: {
                dynamicAnnouncement: "I'm processing your previous request — just a moment!",
                isReadyToBook: false,
                bookingConsentRequired: true,
                conversationMode: 'general_assistant',
                safetyMode: false,
                pickup: '', drop: '', passengers: 1,
                vehicleType: 'any', preference: 'any', detectedLanguage: 'en',
                recommendedProvider: '',
            },
        });
        return true; // request is rate-limited
    }

    // ── All guards passed — count this request ────────────────────────────────
    dailyRequestCount++;
    ipLastCallMap.set(ip, now);

    // 🚨 GEMINI REQUEST LOGGER — every real REST call to Gemini appears here
    console.log('🚨 GEMINI REST REQUEST:', {
        count:  `${dailyRequestCount}/${MAX_DAILY_REQUESTS} today`,
        ip,
        time:   new Date().toISOString(),
        path:   req.path,
    });

    // Cleanup old IP entries to prevent memory leak
    if (ipLastCallMap.size > 500) {
        const cutoff = now - 60_000;
        for (const [k, v] of ipLastCallMap.entries()) {
            if (v < cutoff) ipLastCallMap.delete(k);
        }
    }

    return false; // not rate-limited, proceed
};


// ── Gemini & OpenAI API Keys are now managed by llmRouter ───────────────

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Real-time weather from Open-Meteo (no API key required)
// ─────────────────────────────────────────────────────────────────────────────
const fetchRealWeather = async (coords) => {
    const lat = coords?.lat || 19.9975;
    const lng = coords?.lng || 73.7898;

    try {
        const res  = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,cloud_cover,wind_speed_10m,pressure_msl,dew_point_2m` +
            `&hourly=precipitation_probability&forecast_days=1`
        );
        const data = await res.json();

        if (data?.current) {
            const temp        = Math.round(data.current.temperature_2m);
            const feelsLike   = Math.round(data.current.apparent_temperature);
            const humidity    = data.current.relative_humidity_2m;
            const rain        = data.current.rain        || 0;
            const precip      = data.current.precipitation || 0;
            const code        = data.current.weather_code  || 0;
            const cloudCover  = data.current.cloud_cover   || 0;
            const windSpeed   = Math.round(data.current.wind_speed_10m);
            const pressure    = Math.round(data.current.pressure_msl);
            const dewPoint    = Math.round(data.current.dew_point_2m);
            const rainProb    = data.hourly?.precipitation_probability?.[new Date().getHours()] || 0;

            // Heuristic Meteorological Classifier
            const hasRain         = rain > 1.0 || precip > 1.0;
            const highRainProb    = rainProb >= 60;
            const isHot           = temp >= 33;

            let weatherState = 'Sunny', explanation = 'Clear skies.', activeRainAlert = false;

            if (hasRain && highRainProb) {
                weatherState = 'Heavy Rain';
                explanation  = `Pouring rain (${rain}mm/h), ${rainProb}% chance.`;
                activeRainAlert = true;
            } else if (code >= 95 && !isHot) {
                weatherState = 'Storming';
                explanation  = 'Active thunderstorm warnings.';
                activeRainAlert = true;
            } else if (isHot) {
                weatherState = 'Hot Sunny';
                explanation  = `Warm and sunny at ${temp}°C (feels like ${feelsLike}°C).`;
            } else if (temp >= 25 && cloudCover < 40 && rain === 0) {
                weatherState = 'Sunny';
                explanation  = `Pleasant at ${temp}°C, clear roads.`;
            } else if (cloudCover >= 70 && rain === 0) {
                weatherState = 'Cloudy';
                explanation  = 'Overcast but dry.';
            } else if (rain > 0 && rain <= 1.0) {
                weatherState = rainProb >= 50 ? 'Light Drizzle' : 'Mostly Sunny';
                explanation  = rainProb >= 50 ? `Light drizzle (${rain}mm/h).` : `Slight clouds at ${temp}°C.`;
                activeRainAlert = rainProb >= 50;
            } else {
                weatherState = 'Mostly Sunny';
                explanation  = `Clear at ${temp}°C.`;
            }

            return {
                condition: `${weatherState}, ${temp}°C (feels ${feelsLike}°C), Humidity ${humidity}%, Wind ${windSpeed}km/h, Rain Prob ${rainProb}%`,
                isRainy: activeRainAlert,
                details: { state: weatherState, temp, feelsLike, humidity, windSpeed, cloudCover, rainProb, pressure, dewPoint, explanation },
            };
        }
    } catch (e) {
        console.error('Weather fetch failed:', e.message);
    }

    // Fallback
    return {
        condition: 'Sunny, 30°C, Humidity 40%, Wind 10km/h',
        isRainy: false,
        details: { state: 'Sunny', temp: 30, feelsLike: 32, humidity: 40, windSpeed: 10, cloudCover: 10, rainProb: 5 },
    };
};

// ─────────────────────────────────────────────────────────────────────────────
// HELPER: Markdown fence stripper (defensive — some Gemini versions still wrap JSON)
// ─────────────────────────────────────────────────────────────────────────────
const stripMarkdown = (text) =>
    text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();

// ─────────────────────────────────────────────────────────────────────────────
// 1. parseUserQuery — Main AI chat endpoint
//    POST /api/ai/query
// ─────────────────────────────────────────────────────────────────────────────
const parseUserQuery = async (req, res) => {
    // ── Backend rate limiter — blocks rapid-fire duplicate calls ──
    if (checkRateLimit(req, res)) return;

    try {
        const {
            query,
            chatHistory = [],
            language    = 'en',
            userId,
            firstName,
            coords,
            speakingStyle = 'Professional',
            gender = null,      // Optional: passenger gender for safety rules
        } = req.body;

        if (!query?.trim()) {
            return res.status(400).json({ success: false, message: 'Query string is required.' });
        }

        if (!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY) {
            return res.status(500).json({ success: false, message: 'No LLM API keys configured in .env' });
        }

        // ── Passenger personalisation ─────────────────────────────────────────
        let userName     = firstName || 'Traveller';
        let rideHistory  = 'No previous ride history available.';

        if (userId) {
            try {
                if (userName === 'Traveller') {
                    const dbUser = await User.findById(userId);
                    if (dbUser?.username) userName = dbUser.username;
                }
                const pastBookings = await Booking.find({ passengerId: userId, status: 'completed' })
                    .sort({ createdAt: -1 }).limit(5);

                if (pastBookings?.length > 0) {
                    rideHistory = pastBookings.map((b, i) =>
                        `Ride ${i + 1}: From "${b.pickupLocation}" to "${b.dropLocation}", Fare ₹${b.fare}`
                    ).join('\n');
                }
            } catch (e) {
                console.error('Passenger DB lookup failed:', e.message);
            }
        }

        // ── Live weather ──────────────────────────────────────────────────────
        const weather       = await fetchRealWeather(coords);
        const weatherInfo   = weather.condition;
        const isRainy       = weather.isRainy;

        // ── Safety evaluation ─────────────────────────────────────────────────
        const currentHour   = new Date().getHours();
        const isNightTime   = currentHour >= 20 || currentHour < 6;
        const womenSafety   = evaluateWomenSafety({ gender, hour: currentHour });
        const conversationMode = detectConversationMode(query);

        // ── Build system prompt from master config ────────────────────────────
        // Language is NOT passed here — it's auto-detected by the LLM at runtime.
        // The 'language' field from the frontend is sent inline in the user message
        // as a hint, but the AI is free to detect and respond in the user's language.
        const systemPrompt = buildSystemPrompt({
            userName,
            rideHistory,
            weatherInfo,
            isRainy,
            womenSafety,
            isNightTime,
            speakingStyle,
        });

        // ── Build conversation history for Gemini context window ──────────────
        const contents = [];

        if (Array.isArray(chatHistory)) {
            chatHistory.forEach(msg => {
                if (msg.role === 'user' || msg.role === 'assistant') {
                    contents.push({
                        role: msg.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: msg.content }],
                    });
                }
            });
        }

        // Append current user query with inline context
        contents.push({
            role: 'user',
            parts: [{
                text: [
                    `[Context: Weather="${weatherInfo}", User="${userName}", Language="${language}",`,
                    ` Mode="${conversationMode}", Night="${isNightTime}", SafetyMode="${womenSafety.active}",`,
                    ` UserCoords="${coords ? `${coords.lat}, ${coords.lng}` : 'Unknown'}", SpeakingStyle="${speakingStyle}"]`,
                    `\nPassenger says: "${query}"`,
                ].join(''),
            }],
        });

        // ── Call LLM Router (with automatic fallback) ─────────────────────────
        console.log(`🤖 Attempting LLM generation | Mode: ${conversationMode}`);
        const response = await llmRouter.generateStructuredContent({
            contents,
            systemInstruction: systemPrompt,
            responseSchema: REST_RESPONSE_SCHEMA,
            temperature: REST_LLM_CONFIG.temperature
        });

        if (!response || !response.text) {
            throw new Error('LLM Router returned an empty response.');
        }

        // ── Parse JSON response ───────────────────────────────────────────────
        const rawJson = stripMarkdown(response.text || '');
        let parsed;

        try {
            parsed = JSON.parse(rawJson);
        } catch (parseErr) {
            console.error('JSON parse error. Raw:', rawJson.substring(0, 300));
            throw new Error(`JSON parse error: ${parseErr.message}`);
        }

        // ── Guarantee critical fields ─────────────────────────────────────────
        if (!parsed.dynamicAnnouncement?.trim()) {
            parsed.dynamicAnnouncement =
                `Hi ${userName}! I'm CABGENIE, your personal mobility assistant. Where would you like to go today?`;
        }

        // ── Enforce consent guard ─────────────────────────────────────────────
        // isReadyToBook can ONLY be true if drop is established AND query contains
        // an explicit consent keyword (never just inferred intent).
        const hasExplicitConsent = BOOKING_CONSENT.consentKeywords.some(kw =>
            query.toLowerCase().includes(kw)
        );
        if (parsed.isReadyToBook && (!parsed.drop?.trim() || !hasExplicitConsent)) {
            console.warn('🚨 Consent guard: overriding isReadyToBook to false (no explicit consent or missing drop)');
            parsed.isReadyToBook = false;
            parsed.bookingConsentRequired = true;
        }

        // ── Weather safety override ───────────────────────────────────────────
        if (isRainy && (parsed.vehicleType === 'bike' || parsed.vehicleType === 'auto')) {
            parsed.vehicleType = 'sedan';
            console.log('🌧️  Rain safety override: vehicleType forced to sedan');
        }

        // ── Enrich with server-side fields ────────────────────────────────────
        parsed.conversationMode      = parsed.conversationMode || conversationMode;
        parsed.safetyMode            = parsed.safetyMode ?? womenSafety.active;
        parsed.bookingConsentRequired = parsed.bookingConsentRequired ?? !parsed.isReadyToBook;

        return res.status(200).json({ success: true, data: parsed });

    } catch (error) {
        console.error('parseUserQuery error:', error.message);

        // ── Zero-crash fallback ───────────────────────────────────────────────
        const q     = (req.body.query || '').toLowerCase();
        const fname = req.body.firstName || 'Traveller';

        const fallback = {
            pickup:               req.body.query?.match(/from\s+([A-Za-z\s]+)/i)?.[1]?.trim() || '',
            drop:                 req.body.query?.match(/(?:to|for)\s+([A-Za-z\s]+)/i)?.[1]?.trim() || '',
            passengers:           1,
            luggage:              0,
            vehicleType:          'sedan',
            preference:           'any',
            detectedLanguage:     'en',
            isReadyToBook:        false,      // NEVER auto-book in fallback
            bookingConsentRequired: true,
            conversationMode:     detectConversationMode(req.body.query || ''),
            safetyMode:           false,
            recommendedProvider:  '',
            dynamicAnnouncement:  `Hello ${fname}! I'm CABGENIE, your personal ride concierge. I'm experiencing a brief lag — I'm fully here for you. Where would you like to go today?`,
        };

        return res.status(200).json({ success: true, data: fallback });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. generateCabAnnouncement — Booking screen voice summary
//    POST /api/ai/announce
// ─────────────────────────────────────────────────────────────────────────────
const generateCabAnnouncement = async (req, res) => {
    // ── Backend rate limiter — prevents rapid-fire announcement calls ──
    if (checkRateLimit(req, res)) return;

    try {
        const {
            cabs,
            preference      = 'any',
            language        = 'en',
            pickupLocation  = '',
            dropLocation    = '',
            firstName,
            coords,
            gender          = null,
        } = req.body;

        if (!geminiApiKey) {
            return res.status(500).json({ success: false, message: 'GEMINI_API_KEY not configured in .env' });
        }

        const userName   = firstName || 'Traveller';
        const weather    = await fetchRealWeather(coords);
        const weatherCond = weather.condition;
        const isRainy    = weather.isRainy;
        const safetyEval = evaluateWomenSafety({ gender, hour: new Date().getHours() });

        let systemInstruction;

        if (!cabs || cabs.length === 0) {
            systemInstruction = `
You are CABGENIE, a warm and helpful AI mobility concierge.
Apologise politely to "${userName}" — no cabs were found from "${pickupLocation}" to "${dropLocation}".
Suggest they try a slightly different pickup point or a different time.
Respond fluently in the passenger's language: "${language}".
Keep it natural, conversational, and under 2 sentences.
Return ONLY the spoken text. No markdown, no JSON.
            `.trim();
        } else {
            const cabSummary = cabs.map(c => ({
                provider:    c.provider,
                vehicleName: c.vehicleType?.name || c.vehicleType,
                fare:        c.fare?.totalFare || c.fare,
                eta:         c.eta,
                rating:      c.rating,
                driverName:  c.driver?.name || c.driver,
            }));

            systemInstruction = `
You are CABGENIE, a premium AI voice concierge.
The passenger "${userName}" is travelling from "${pickupLocation}" to "${dropLocation}".
Available cab options: ${JSON.stringify(cabSummary)}

Passenger preference: ${preference}
Weather: ${weatherCond}
${safetyEval.active ? `Safety Mode Active: ${safetyEval.reason}` : ''}

Instructions:
1. Recommend ONE best cab in 2–3 warm, conversational sentences.
2. Mention: provider, driver name, estimated fare, ETA.
3. ${isRainy ? 'Weather is rainy — confirm you chose a closed cab and why it keeps them safe.' : 'Weather is fine — focus on the best value/comfort option.'}
4. ${safetyEval.active ? 'Safety mode is active — mention the driver is verified and highly rated for reassurance.' : ''}
5. End with: "Shall I go ahead and book this for you?" — this is the consent ask.
6. Respond fluently in language: "${language}". Use natural native idioms.
7. Return ONLY the spoken text. No markdown, no JSON, no bullet points.
            `.trim();
        }

        // ── Call LLM Router ───────────────────────────────────────────────────
        let announcementText = '';
        
        try {
            const resp = await llmRouter.generateSimpleContent({
                contents: [{ role: 'user', parts: [{ text: `Generate cab announcement in language: ${language}` }] }],
                systemInstruction,
                temperature: 0.9,
            });

            const text = resp?.text?.trim?.() || '';
            if (text) {
                announcementText = text;
                console.log(`✅ Announcement generated successfully`);
            }
        } catch (modelErr) {
            console.warn(`⚠️ Announcement model failed:`, modelErr.message);
        }

        if (!announcementText) {
            announcementText = `Great news, ${userName}! I've found the best available ride for your journey. Please check the options on screen and let me know if you'd like me to book one for you.`;
        }

        return res.status(200).json({ success: true, announcement: announcementText });

    } catch (error) {
        console.error('generateCabAnnouncement error:', error.message);

        // Language-aware fallback
        const lang = req.body.language || 'en';
        const fallbacks = {
            hi: 'मैंने आपके लिए सबसे बेहतरीन गाड़ियाँ ढूंढ ली हैं। कृपया स्क्रीन पर देखें और मुझे बताएँ कि क्या आप बुकिंग करना चाहते हैं।',
            mr: 'मी तुमच्यासाठी सर्वोत्तम गाड्या शोधल्या आहेत. कृपया स्क्रीनवर पाहा आणि सांगा बुकिंग करायची का?',
        };

        const fallbackMsg = fallbacks[lang] ||
            `Your ride options are ready! Please review them on screen and let me know if you'd like me to book one.`;

        return res.status(200).json({ success: true, announcement: fallbackMsg });
    }
};

module.exports = { parseUserQuery, generateCabAnnouncement };
