const express = require('express');
const router = express.Router();
const axios = require('axios');

let useElevenLabsForEnglishNext = false;

// Route: POST /api/tts/speak
// Body: { text: "string", language: "en" | "hi" | ... }
router.post('/speak', async (req, res) => {
    try {
        const { text, language = 'en', speakingStyle = 'Cool Dude' } = req.body;
        if (!text) return res.status(400).json({ error: 'Text is required' });

        const isEnglish = language.toLowerCase() === 'en' || language.toLowerCase() === 'en-us' || language.toLowerCase() === 'en-in';

        // Rotate between Deepgram and ElevenLabs for English
        let useElevenLabs = !isEnglish; // Always use ElevenLabs for non-English
        if (isEnglish) {
            useElevenLabs = useElevenLabsForEnglishNext;
            useElevenLabsForEnglishNext = !useElevenLabsForEnglishNext; // toggle for next time
        }

        if (!useElevenLabs) {
            // Use Deepgram Aura for English
            const DEEPGRAM_API_KEY = process.env.DEEPGRAM_API_KEY;
            if (!DEEPGRAM_API_KEY) throw new Error("DEEPGRAM_API_KEY missing");

            const response = await axios({
                method: 'POST',
                url: 'https://api.deepgram.com/v1/speak?model=aura-asteria-en',
                headers: {
                    'Authorization': `Token ${DEEPGRAM_API_KEY}`,
                    'Content-Type': 'application/json'
                },
                data: { text: text },
                responseType: 'stream'
            });

            res.setHeader('Content-Type', 'audio/mpeg');
            response.data.pipe(res);

        } else {
            // Use ElevenLabs for both English (when rotated) and Multilingual
            const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
            if (!ELEVENLABS_API_KEY) throw new Error("ELEVENLABS_API_KEY missing");

            let voiceId = "";
            const style = speakingStyle.toLowerCase();

            if (isEnglish) {
                // English Voice IDs
                if (style === 'professional') {
                    voiceId = "BtWabtumIemAotTjP5sk";
                } else if (style === 'casual') {
                    voiceId = "1YGgSmpRGVzkcaI7zhbX";
                } else {
                    voiceId = "aWSwMfJOK8iYZivczje6"; // Cool Dude default for English
                }
            } else {
                // Multilingual/Hindi Voice IDs
                if (style === 'professional') {
                    voiceId = "WuePGPKIAIKI8COZpzce";
                } else if (style === 'casual') {
                    voiceId = "oscRKPepfCle4xJixCOI";
                } else {
                    voiceId = "cFvQm3lZl5miSWHxawFj"; // Cool Dude default for Hindi
                }
            }

            const response = await axios({
                method: 'POST',
                url: `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/stream`,
                headers: {
                    'xi-api-key': ELEVENLABS_API_KEY,
                    'Content-Type': 'application/json'
                },
                data: {
                    text: text,
                    model_id: "eleven_multilingual_v2", // Turbo v2.5 can also be used if preferred, but multilingual_v2 is standard. eleven_turbo_v2_5 is usually better for latency.
                    voice_settings: {
                        similarity_boost: 0.75,
                        stability: 0.5
                    }
                },
                responseType: 'stream'
            });

            res.setHeader('Content-Type', 'audio/mpeg');
            response.data.pipe(res);
        }
    } catch (error) {
        console.error("TTS Proxy Error:", error.response?.data || error.message);
        res.status(500).json({ error: 'TTS Generation Failed' });
    }
});

module.exports = router;
