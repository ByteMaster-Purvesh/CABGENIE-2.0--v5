import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, Send, Car, Sparkles, Navigation, Plus, MapPin, Calendar, Clock, Plane, Building, UserPlus, ChevronDown, ChevronUp, X, Volume2, VolumeX, Globe, Edit2, Paperclip, CloudUpload, FilePlus, AudioLines, Briefcase, Coffee, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import AIParticleSphere from './AIParticleSphere';
import { useGeminiLive } from '../../hooks/useGeminiLive';
import { ttsService } from '../../services/ttsService';

// ─── Script-Based Language Detector ─────────────────────────────────────────
// Detects the writing system of text using Unicode block ranges.
// No API call needed — runs instantly on any string.
// Returns an ISO 639-1 code that maps to Google Translate TTS (tl= param).
/**
 * Detects the writing system of text using Unicode block ranges.
 * No API call — runs instantly on any string.
 *
 * @param text        The text to analyse
 * @param sessionLang Optional hint: the user's current session language ('mr', 'hi', etc.)
 *                    Used to disambiguate scripts shared by multiple languages (e.g. Devanagari).
 * @returns ISO 639-1 code matching a Google Translate TTS language (tl= param)
 */
function detectScriptLanguage(text: string, sessionLang?: string): string {
  if (!text || text.trim().length === 0) return 'en';
  const sample = text.slice(0, 200); // check first 200 chars for accuracy

  // Count characters per Unicode block
  const scripts: Record<string, number> = {
    devanagari: (sample.match(/[\u0900-\u097F]/g) || []).length, // Hindi + Marathi + Nepali
    ta:  (sample.match(/[\u0B80-\u0BFF]/g) || []).length, // Tamil
    te:  (sample.match(/[\u0C00-\u0C7F]/g) || []).length, // Telugu
    kn:  (sample.match(/[\u0C80-\u0CFF]/g) || []).length, // Kannada
    ml:  (sample.match(/[\u0D00-\u0D7F]/g) || []).length, // Malayalam
    gu:  (sample.match(/[\u0A80-\u0AFF]/g) || []).length, // Gujarati
    pa:  (sample.match(/[\u0A00-\u0A7F]/g) || []).length, // Gurmukhi (Punjabi)
    bn:  (sample.match(/[\u0980-\u09FF]/g) || []).length, // Bengali
    ur:  (sample.match(/[\u0600-\u06FF]/g) || []).length, // Arabic / Urdu
    ja:  (sample.match(/[\u3040-\u30FF\u4E00-\u9FFF]/g) || []).length, // Japanese
    ko:  (sample.match(/[\uAC00-\uD7AF]/g) || []).length, // Korean
    ru:  (sample.match(/[\u0400-\u04FF]/g) || []).length, // Cyrillic (Russian + others)
    zh:  (sample.match(/[\u4E00-\u9FFF]/g) || []).length, // Chinese
  };

  // Find the dominant script (at least 2 chars to avoid false positives on mixed text)
  const best = Object.entries(scripts).reduce(
    (a, b) => (b[1] > a[1] ? b : a), ['latin', 0]
  );

  if (best[1] < 2) return 'en'; // Predominantly Latin/ASCII → English

  if (best[0] === 'devanagari') {
    // Devanagari is shared by Hindi AND Marathi — they cannot be distinguished by Unicode alone.
    // Use the session language as a hint. Marathi-specific common words can also help.
    const marathiWords = /\b(आहे|आहेत|तुम्ही|तुमचा|तुमची|माझा|माझी|कुठे|मला|आम्ही|तुम्हाला|जायचे|सांगा|मी|हे)\b/;
    if (marathiWords.test(sample)) return 'mr';
    if (sessionLang === 'mr') return 'mr'; // user chose Marathi → trust it
    return 'hi'; // default Devanagari → Hindi
  }

  return best[0];
}


// Extending window object for SpeechRecognition
declare global {
  interface Window {
    SpeechRecognition: unknown;
    webkitSpeechRecognition: unknown;
  }
}

interface Message {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  /** ISO 639-1 language code Gemini detected for this response, e.g. 'mr', 'hi', 'ta' */
  detectedLang?: string;
}

interface SpokenLang {
  code: string;
  name: string;
  flag: string;
  locale: string;
}

const SPOKEN_LANGUAGES: SpokenLang[] = [
  // ── Auto-detect (default) ──────────────────────────────────────────
  { code: 'auto', name: 'Auto Detect', flag: '🌐', locale: '' },
  // ── Indian Languages ─────────────────────────────────────────
  { code: 'en', name: 'English', flag: '🇺🇸', locale: 'en-US' },
  { code: 'hi', name: 'Hindi (हिंदी)', flag: '🇮🇳', locale: 'hi-IN' },
  { code: 'mr', name: 'Marathi (मराठी)', flag: '🇮🇳', locale: 'mr-IN' },
  { code: 'gu', name: 'Gujarati (ગુજરાતી)', flag: '🇮🇳', locale: 'gu-IN' },
  { code: 'ta', name: 'Tamil (தமிழ்)', flag: '🇮🇳', locale: 'ta-IN' },
  { code: 'te', name: 'Telugu (తెలుగు)', flag: '🇮🇳', locale: 'te-IN' },
  { code: 'kn', name: 'Kannada (ಕನ್ನಡ)', flag: '🇮🇳', locale: 'kn-IN' },
  { code: 'ml', name: 'Malayalam (മലയാളം)', flag: '🇮🇳', locale: 'ml-IN' },
  { code: 'pa', name: 'Punjabi (ਪੰਜਾਬੀ)', flag: '🇮🇳', locale: 'pa-IN' },
  { code: 'bn', name: 'Bengali (বাংলা)', flag: '🇮🇳', locale: 'bn-IN' },
  { code: 'ur', name: 'Urdu (اردو)', flag: '🇵🇰', locale: 'ur-PK' },
  // ── International Languages ──────────────────────────────────
  { code: 'ar', name: 'Arabic (العربية)', flag: '🇸🇦', locale: 'ar-SA' },
  { code: 'fr', name: 'French (Français)', flag: '🇫🇷', locale: 'fr-FR' },
  { code: 'de', name: 'German (Deutsch)', flag: '🇩🇪', locale: 'de-DE' },
  { code: 'es', name: 'Spanish (Español)', flag: '🇪🇸', locale: 'es-ES' },
  { code: 'pt', name: 'Portuguese (Português)', flag: '🇧🇷', locale: 'pt-BR' },
  { code: 'ru', name: 'Russian (Русский)', flag: '🇷🇺', locale: 'ru-RU' },
  { code: 'ja', name: 'Japanese (日本語)', flag: '🇯🇵', locale: 'ja-JP' },
  { code: 'zh', name: 'Chinese (中文)', flag: '🇨🇳', locale: 'zh-CN' },
  { code: 'ko', name: 'Korean (한국어)', flag: '🇰🇷', locale: 'ko-KR' },
];

const AIHome: React.FC = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isActiveVoice, setIsActiveVoice] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPreparingJourney, setIsPreparingJourney] = useState(false);
  const [isVoiceMode, setIsVoiceMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isSphereHovered, setIsSphereHovered] = useState(false);
  
  // New States for Conversational & Multilingual Concierge
  const [messages, setMessages] = useState<Message[]>([]);
  // Default to 'auto' — AI detects language at runtime
  const [spokenLanguage, setSpokenLanguage] = useState<string>('auto');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isStyleDropdownOpen, setIsStyleDropdownOpen] = useState(false);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [speakingStyle, setSpeakingStyle] = useState('Professional');
  const [showGradient, setShowGradient] = useState(true);
  const navigate = useNavigate();

  const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
  const { isMicActive, isAiSpeaking, userVoiceIntensity, connectLive, disconnectLive, startMic, stopMic, isLiveConnected } = useGeminiLive(
    apiUrl,
    // onUserFinalText
    (transcript) => {
      console.log("Final User Speech:", transcript);
      setInputText('');
      setMessages(prev => [
        ...prev,
        { id: Date.now().toString(), sender: 'user', text: transcript }
      ]);
    },
    // onUserInterimText
    (interimText) => {
      setInputText(interimText);
    },
    // onAITextChunk
    (chunk) => {
      // Append chunk to the last AI message, or create a new one if the last was user's.
      // Also detect the script language from the text so we can speak it correctly.
      setMessages(prev => {
        const newMsgs = [...prev];
        const scriptLang = detectScriptLanguage(chunk, spokenLanguage);
        if (newMsgs.length > 0 && newMsgs[newMsgs.length - 1].sender === 'ai') {
          newMsgs[newMsgs.length - 1].text += chunk;
          // Upgrade detectedLang if we now see a non-English script
          if (scriptLang !== 'en') {
            newMsgs[newMsgs.length - 1].detectedLang = scriptLang;
          } else if (!newMsgs[newMsgs.length - 1].detectedLang) {
            newMsgs[newMsgs.length - 1].detectedLang = 'en';
          }
        } else {
          newMsgs.push({
            id: Date.now().toString(),
            sender: 'ai',
            text: chunk,
            detectedLang: scriptLang,
          });
        }
        return newMsgs;
      });

      // ── Multilingual Voice Agent TTS ──────────────────────────────────────
      // Deepgram Aura-2 ('aura-2-odysseus-en') is ENGLISH-ONLY.
      // When Gemini replies in Marathi/Hindi/Tamil etc., Aura reads it with
      // an English accent — sounds terrible.
      //
      // FIX: Detect the script of the AI response. If it's non-English,
      // skip Aura-2 PCM audio entirely and use Google Translate TTS instead.
      // The PCM audio from Deepgram still arrives via 'ai-audio-chunk' but the
      // AudioContext is simply not played for non-English (handled in useGeminiLive
      // via the isMuted mechanism exposed through onAITextChunk).
      //
      // For Voice Agent mode: collect the full utterance (200ms silence window)
      // then speak() via the correct TTS engine.
      const detectedScriptLang = detectScriptLanguage(chunk, spokenLanguage);
      if (detectedScriptLang !== 'en' && isVoiceMode) {
        // Non-English voice agent response → use browser/Google TTS instead of Aura-2
        // Small debounce so we collect the full sentence before speaking
        if ((window as any)._voiceAgentTTSTimer) clearTimeout((window as any)._voiceAgentTTSTimer);
        (window as any)._voiceAgentTTSTimer = setTimeout(() => {
          // Get the latest AI message text for complete utterance
          setMessages(prev => {
            const lastAI = [...prev].reverse().find(m => m.sender === 'ai');
            if (lastAI?.text) {
              speak(lastAI.text, lastAI.detectedLang || detectedScriptLang);
            }
            return prev; // no mutation needed
          });
        }, 200);
      }
    },
    // onFunctionCall
    (functionCall) => {
      if (functionCall.name === 'bookCab') {
        const args = functionCall.args as any;
        navigate('/booking', { state: { 
          pickup: args.pickup, 
          drop: args.drop, 
          passengers: args.passengers, 
          vehicleType: args.vehicleType 
        }});
      }
    },
    // language — pass the selected UI language so Voice Agent speaks in it
    spokenLanguage
  );

  // Socket is managed internally by useGeminiLive — no need to call connectLive.
  // Empty deps [] ensures this runs only once on mount, never on re-renders.
  useEffect(() => {
    // Socket auto-connects in the hook. This is intentionally empty.
    return () => disconnectLive();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setCoords({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => console.log('Geolocation error:', err),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    }
  }, []);

  const gradientTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const triggerGradient = () => {
    setShowGradient(true);
    if (gradientTimeoutRef.current) clearTimeout(gradientTimeoutRef.current);
    gradientTimeoutRef.current = setTimeout(() => {
      setShowGradient(false);
    }, 2000);
  };

  useEffect(() => {
    triggerGradient();
    return () => {
      if (gradientTimeoutRef.current) clearTimeout(gradientTimeoutRef.current);
    };
  }, []);

  const recognitionRef = useRef<unknown>(null);
  const speakingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const silenceSubmitTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const fallbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const gTranslateAudioRef = useRef<HTMLAudioElement | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  // ── Rate-limit guards ─────────────────────────────────────────────────────
  // Prevents rapid-fire Gemini API calls from interim voice transcripts.
  // MIN_CALL_INTERVAL_MS: minimum time between successive /api/ai/query calls.
  const lastApiCallRef    = useRef<number>(0);
  const isProcessingRef   = useRef<boolean>(false); // sync ref mirrors isProcessing state
  const MIN_CALL_INTERVAL_MS = 2000; // Reduced to 2s so the backend handles the 15s limit gracefully with 429 messages

  useEffect(() => {
    if (chatEndRef.current) {
      const container = chatEndRef.current.closest('.overflow-y-auto');
      if (container) {
        container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
      } else {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [messages, isProcessing]);

  /**
   * Returns a fast local greeting — NO API call.
   * In 'auto' mode, uses a universal multilingual welcome that invites any language.
   * Saves 1–2 Gemini calls per session start.
   */
  const getLocalGreeting = (langCode: string): string => {
    const name = (user as any)?.profile?.firstName || 'there';
    // Auto-detect mode: universal multilingual welcome
    if (langCode === 'auto') {
      return `Hello ${name}! I'm CABGENIE, your personal AI ride concierge. You can speak to me in any language — English, Hindi, Marathi, Tamil, Arabic, French, or any other. Where would you like to go today?`;
    }
    const greetings: Record<string, string> = {
      en: `Hello ${name}! I'm CABGENIE, your personal ride concierge. Where would you like to go today?`,
      hi: `नमस्ते ${name}! मैं CABGENIE हूँ, आपका निजी राइड कंसीयर्ज। आज आप कहाँ जाना चाहते हैं?`,
      mr: `नमस्कार ${name}! मी CABGENIE आहे, तुमचा वैयक्तिक राइड सहायक. आज तुम्हाला कुठे जायचे आहे?`,
      gu: `નમસ્તે ${name}! હું CABGENIE છું, તમારો અંગત રાઇડ સહાયક. આજે તમે ક્યાં જવા માગો છો?`,
      ta: `வணக்கம் ${name}! நான் CABGENIE, உங்கள் தனிப்பட்ட ரைட் கான்சியர்ஜ். இன்று எங்கே செல்ல விரும்புகிறீர்கள்?`,
      te: `నమస్కారం ${name}! నేను CABGENIE, మీ వ్యక్తిగత రైడ్ సహాయకుడు. ఈరోజు మీరు ఎక్కడికి వెళ్ళాలనుకుంటున్నారు?`,
      kn: `ನಮಸ್ಕಾರ ${name}! ನಾನು CABGENIE, ನಿಮ್ಮ ವ್ಯಕ್ತಿಗತ ರೈಡ್ ಸಹಾಯಕ. ಇಂದು ನೀವು ಎಲ್ಲಿ ಹೋಗಬೇಕು?`,
      ml: `നമസ്കാരം ${name}! ഞാൻ CABGENIE, നിങ്ങളുടെ വ്യക്തിഗത റൈഡ് സഹായകൻ. ഇന്ന് നിങ്ങൾക്ക് എവിടെ പോകണം?`,
      pa: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ${name}! ਮੈਂ CABGENIE ਹਾਂ, ਤੁਹਾਡਾ AI ਸਹਾਇਕ. ਅੱਜ ਤੁਸੀਂ ਕਿੱਥੇ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ?`,
      bn: `হ্যালো ${name}! আমি CABGENIE, আপনার ব্যক্তিগত রাইড সহায়ক. আজ আপনি কোথায় যেতে চান?`,
      ur: `اسلام علیکم ${name}! میں CABGENIE ہوں، آپکا ذاتی سفر سہایک. آج آپ کہاں جانا چاہتے ہیں؟`,
      ru: `Привет, ${name}! Я CABGENIE, ваш персональный консьерж. Куда вы хотите поехать сегодня?`,
      es: `¡Hola, ${name}! Soy CABGENIE, tu asistente de viajes. ¿A dónde quieres ir hoy?`,
      ar: `مرحباً ${name}! أنا CABGENIE، مساعدك الشخصي للرحلات. إلى أين تريد الذهاب اليوم؟`,
      fr: `Bonjour ${name}! Je suis CABGENIE, votre assistant de voyage. Où souhaitez-vous aller aujourd'hui?`,
      de: `Hallo ${name}! Ich bin CABGENIE, Ihr persönlicher Reiseassistent. Wohin möchten Sie heute fahren?`,
      pt: `Olá ${name}! Sou CABGENIE, seu assistente de viagem pessoal. Para onde você quer ir hoje?`,
      ja: `こんにちは、${name}！私はCABGENIE、あなたの専属ライドコンシェルジュです。今日はどちらへ行かれますか？`,
      zh: `你好，${name}！我是CABGENIE，您的专属出行助手。今天您想去哪里？`,
    };
    return greetings[langCode] || greetings['en'];
  };

  useEffect(() => {
    if (isVoiceMode) {
      const greeting = getLocalGreeting(spokenLanguage);
      const timer = setTimeout(() => {
        setMessages([{ id: Date.now().toString(), sender: 'ai', text: greeting }]);
        speak(greeting, spokenLanguage, () => { startListening(); });
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [isVoiceMode]); // Trigger greeting when entering Voice Mode

  useEffect(() => {
    return () => {
      try {
        if (recognitionRef.current) {
          (recognitionRef.current as {stop?: () => void}).stop?.();
        }
      } catch (e) { console.error(e); }
      if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
      if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);
      if (fallbackTimeoutRef.current) clearTimeout(fallbackTimeoutRef.current);
      ttsService.cancel();
      // Stop any Google Translate TTS audio
      if (gTranslateAudioRef.current) {
        gTranslateAudioRef.current.pause();
        gTranslateAudioRef.current.src = '';
      }
    };
  }, []);

  const isSafetyHours = () => {
    const hrs = new Date().getHours();
    return hrs >= 20 || hrs < 6;
  };

  const startListening = (autoSubmit: boolean = true) => {
    // ── Guard: never start listening while AI is processing a previous query ──
    if (isProcessingRef.current) {
      console.log('[STT] Skipping startListening — AI still processing previous query');
      return;
    }

    // ── Guard: Deepgram Voice Agent is active — don't double up with Web Speech ──
    // When isMicActive is true, Deepgram already handles STT → Gemini entirely.
    // Running browser SpeechRecognition on top causes duplicate Gemini calls.
    if (isMicActive) {
      console.log('[STT] Skipping browser SpeechRecognition — Deepgram Voice Agent is active');
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input is not supported in your browser. Please try using Google Chrome, Edge, or Safari.");
      return;
    }

    try {
      if (recognitionRef.current) {
        try { (recognitionRef.current as any).abort(); } catch (e) { /* ignore */ }
      }

      const recognition: any = new (SpeechRecognition as any)();
      recognition.continuous = true;
      recognition.interimResults = true;

      const currentLangObj = SPOKEN_LANGUAGES.find(l => l.code === spokenLanguage);
      // 'auto' has empty locale — browser STT falls back to en-US.
      // Deepgram on the backend uses detect_language=true for true multilingual support.
      recognition.lang = (currentLangObj?.locale) || 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setIsActiveVoice(false);
        if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);
      };

      recognition.onspeechstart = () => {
        setIsActiveVoice(true);
        ttsService.cancel();
      };

      recognition.onspeechend = () => setIsActiveVoice(false);

      recognition.onresult = (event: any) => {
        setIsActiveVoice(true);
        if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
        speakingTimeoutRef.current = setTimeout(() => setIsActiveVoice(false), 1500);

        if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);

        // Collect only FINAL results — skip pure interim to reduce noise
        let finalTranscript = '';
        let interimTranscript = '';
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        // Show interim text in input box (UI only — no API call)
        const displayText = finalTranscript || interimTranscript;
        setInputText(displayText);

        // Barge-in: cancel TTS if user is speaking
        if (displayText.trim()) {
          ttsService.cancel();
        }

        // Only schedule auto-submit if we have *some* content
        // Use a longer silence window (3s) to wait for natural sentence completion
        if (autoSubmit && displayText.trim()) {
          silenceSubmitTimeoutRef.current = setTimeout(() => {
            try { recognition.stop(); } catch (e) { /* ignore */ }
            // Use finalTranscript if available, otherwise fall back to full interim
            const queryText = finalTranscript.trim() || displayText.trim();
            if (queryText) processQuery(queryText);
          }, 3000); // ← increased from 2.2s to 3s — reduces accidental partial submissions
        }
      };

      recognition.onerror = (event: { error: string }) => {
        console.error('Speech recognition error', event.error);
        if (event.error !== 'no-speech') {
          setIsListening(false);
          setIsActiveVoice(false);
        }
        if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);
      };

      recognition.onend = () => {
        setIsListening(false);
        setIsActiveVoice(false);
      };

      recognitionRef.current = recognition;
      setInputText('');
      recognition.start();
    } catch (err) {
      console.error("Microphone start error:", err);
    }
  };

  /**
   * ── Multi-Tier TTS Engine ─────────────────────────────────────────────────
   *
   * Tier 1 — Browser Web Speech API (works if OS has the voice installed)
   * Tier 2 — Google Translate TTS (free, no key — covers ALL languages
   *           including Marathi, Hindi, Gujarati, Tamil, etc.)
   *
   * This ensures the AI is ALWAYS heard in the selected language at full
   * volume, even when the user's OS has no native mr-IN / hi-IN voice.
   */

  const speak = (text: string, langPrefixOverride?: string, onEndCallback?: () => void, msgId?: string) => {
    if (isMuted) {
      onEndCallback?.();
      return;
    }

    ttsService.cancel();
    if (msgId) setSpeakingMsgId(msgId);

    const resolvedLang = (langPrefixOverride && langPrefixOverride !== 'auto') ? langPrefixOverride
                       : (spokenLanguage !== 'auto') ? spokenLanguage
                       : 'en';
    const activeLangPrefix = resolvedLang;

    ttsService.speak(text, activeLangPrefix, () => {
      setSpeakingMsgId(null);
      if (onEndCallback) onEndCallback();
    }, msgId, speakingStyle);
  };

  const toggleListening = (e?: React.MouseEvent) => {
    e?.preventDefault();
    if (isListening) {
      try { (recognitionRef.current as {stop?: () => void})?.stop?.(); } catch (err) { /* ignore */ }
      setIsListening(false);
      setIsActiveVoice(false);
      setIsVoiceMode(false);
      ttsService.cancel();
    } else {
      setIsVoiceMode(true);
      // Use local greeting — no extra Gemini API call here
      const greeting = getLocalGreeting(spokenLanguage);
      setTimeout(() => {
        speak(greeting, spokenLanguage, () => {
          if (isVoiceMode) startListening();
        });
      }, 300);
    }
  };

  const handleMicDictation = (e?: React.MouseEvent) => {
    e?.preventDefault();
    if (isListening) {
      try { (recognitionRef.current as any)?.stop(); } catch(err){}
      setIsListening(false);
      setIsActiveVoice(false);
    } else {
      startListening(true);
    }
  };
  const handleMicClick = (e?: React.MouseEvent) => {
    e?.preventDefault();
    // ── Exclusive Deepgram Voice Agent control ──
    // Never run browser SpeechRecognition alongside the Deepgram agent.
    if (isMicActive) {
      stopMic();
      setIsListening(false);
      setIsActiveVoice(false);
    } else {
      // Stop browser SpeechRecognition first if somehow running
      if (isListening) {
        try { (recognitionRef.current as any)?.stop(); } catch (err) { /* ignore */ }
        setIsListening(false);
        setIsActiveVoice(false);
      }
      startMic();
    }
  };

  const handleLanguageChange = (langCode: string) => {
    setSpokenLanguage(langCode);
    setIsDropdownOpen(false);

    // Use local greeting — no extra Gemini API call on language switch
    const greeting = getLocalGreeting(langCode);

    setMessages(prev => [
      ...prev,
      { id: Date.now().toString(), sender: 'ai', text: greeting }
    ]);

    // For 'auto', speak greeting in English (the greeting itself invites any language)
    const ttsLang = langCode === 'auto' ? 'en' : langCode;
    speak(greeting, ttsLang, () => {
      if (isVoiceMode) startListening();
    });
  };

  const parseVoiceQuery = (query: string) => {
    let pickup = '';
    let drop = '';
    let passengers = 1;
    let luggage = 0;
    let vehicleType = 'any';

    let cleanQuery = query.toLowerCase();

    // 1. Passengers
    const passMatch = cleanQuery.match(/(\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+(people|persons|passengers|members)/);
    if (passMatch) {
      const numMap: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
      passengers = isNaN(parseInt(passMatch[1])) ? (numMap[passMatch[1]] || 1) : parseInt(passMatch[1]);
    }

    // 2. Vehicle Type
    if (cleanQuery.match(/group|tempo|van|minibus/)) {
      vehicleType = 'tempo';
    } else if (cleanQuery.match(/boot space|luggage|suv|big car|spacious/)) {
      vehicleType = 'suv';
    } else if (cleanQuery.match(/luxurious|luxury|premium|expensive|classy/)) {
      vehicleType = 'premium';
    } else if (cleanQuery.match(/cheap|inexpensive|not too expensive|budget|economy|mini/)) {
      vehicleType = 'mini';
    } else if (cleanQuery.match(/sedan|comfortable|standard/)) {
      vehicleType = 'sedan';
    }

    // 3. Locations
    cleanQuery = cleanQuery
      .replace(/\b(book|need|want|find|search)\b(?:\s+(?:a|an|the))?\s*(?:cab|taxi|ride|car)?\s+(for|from)/g, 'from')
      .replace(/\b(?:go|travel|head)(?:ing)?\s+(for|from)/g, 'from')
      .replace(/\b(?:take|drop)\s+me\s+(at|to)\b/g, 'to')
      .replace(/\bpick\s+me\s+up\s+from\b/g, 'from')
      .replace(/\b(?:go|travel|head)(?:ing)?\s+to\b/g, 'to')
      .replace(/\bi\s+(?:want|need|would\s+like)\s+to\b/g, '')
      .replace(/\b(?:book|find|search)\b(?:\s+(?:a|an|the))?\s*(?:cab|taxi|ride|car)?\s+to\b/g, 'to')
      .trim();

    const lookahead = `(?=\\s+(at|for|with|tomorrow|today|tonight|on|in|around|about|and|but|or|$))`;

    // Try finding "from X to Y"
    const fromToRegex = new RegExp(`(?:from)\\s+(.+?)\\s+to\\s+(.+?)${lookahead}`, 'i');
    const fromToMatch = cleanQuery.match(fromToRegex);

    if (fromToMatch) {
      pickup = fromToMatch[1].trim();
      drop = fromToMatch[2].trim();
    } else {
      const fromRegex = new RegExp(`(?:from)\\s+(.+?)${lookahead}`, 'i');
      const fromMatch = cleanQuery.match(fromRegex);
      if (fromMatch) pickup = fromMatch[1].trim();

      const toRegex = new RegExp(`\\bto\\s+(?!book|go|travel|find|get|need)(.+?)${lookahead}`, 'i');
      const toMatch = cleanQuery.match(toRegex);
      if (toMatch) drop = toMatch[1].trim();
    }

    if (!drop && !pickup) {
       drop = cleanQuery
          .replace(/\b(cab|taxi|ride|car|please|can|you|just)\b/ig, '')
          .replace(/\b(for|with|tomorrow|today|tonight|on|in|around|about|and|but|or|at)\b.*/i, '')
          .trim();
    }

    if (pickup) pickup = pickup.charAt(0).toUpperCase() + pickup.slice(1);
    if (drop) drop = drop.charAt(0).toUpperCase() + drop.slice(1);

    return { pickup, drop, passengers, luggage, vehicleType };
  };

  const processQuery = async (query: string) => {
    if (!query.trim()) return;

    // ── DOUBLE GUARD: prevent overlapping / rapid-fire API calls ────────────────────
    // 1. Sync ref check (fastest — no re-render lag)
    if (isProcessingRef.current) {
      console.warn('[AI] Blocked duplicate processQuery — previous call still running');
      return;
    }
    // 2. Cooldown check: enforce minimum 4 s between successive Gemini calls
    const now = Date.now();
    const elapsed = now - lastApiCallRef.current;
    if (elapsed < MIN_CALL_INTERVAL_MS) {
      const remaining = ((MIN_CALL_INTERVAL_MS - elapsed) / 1000).toFixed(1);
      console.warn(`[AI] Rate-limit guard: ${remaining}s cooldown remaining. Query dropped.`);
      return;
    }

    // Mark as processing (both state + ref)
    lastApiCallRef.current  = now;
    isProcessingRef.current = true;
    if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);

    // Track if user used voice or text
    const queryWasVoice = isVoiceMode || isListening;
    setIsProcessing(true);

    // Append user message immediately
    const userMessage: Message = { id: Date.now().toString(), sender: 'user', text: query };
    setMessages(prev => [...prev, userMessage]);
    setInputText('');

    try {
      const apiUrl = (import.meta.env.VITE_API_URL || '/api').trim();
      
      // Map message thread to backend OpenAI history
      const historyPayload = messages.map(m => ({
        role: m.sender === 'ai' ? 'assistant' : 'user',
        content: m.text
      }));

      // Enhanced Payload with userId and firstName for Gemini personalization!
      const response = await fetch(`${apiUrl}/ai/query`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          query, 
          chatHistory: historyPayload, 
          language: spokenLanguage,
          userId: (user as any)?._id || (user as any)?.id || '',
          firstName: firstName,
          coords: coords,
          speakingStyle: speakingStyle
        })
      });
      
      const resData = await response.json();
      setIsProcessing(false);
      isProcessingRef.current = false; // release guard

      if (resData.success && resData.data) {
        const { pickup, drop, passengers, luggage, vehicleType, preference, dynamicAnnouncement, detectedLanguage, isReadyToBook } = resData.data;
        
        // Safety guard: only allow redirection if both drop location and booking intent are present and valid
        // In voice mode, we require explicit confirmation to redirect so the continuous conversation doesn't break
        const isConfirming = /\b(confirm|yes|book it|book this|proceed|done)\b/i.test(query);
        const validatedReadyToBook = (isVoiceMode ? isConfirming : !!isReadyToBook) && !!drop && drop.trim() !== '';

        // Append AI message — stamp detectedLanguage so 'Read aloud' uses the right voice.
        // Resolution priority:
        //   1. Gemini's detectedLanguage field (most accurate)
        //   2. User's explicitly selected spokenLanguage (if not 'auto')
        //   3. Script detection on the response text (catches cases where Gemini returns null)
        const resolvedDetectedLang = (detectedLanguage && detectedLanguage !== 'auto') ? detectedLanguage
          : (spokenLanguage !== 'auto') ? spokenLanguage
          : detectScriptLanguage(dynamicAnnouncement || '', spokenLanguage);
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: dynamicAnnouncement,
          detectedLang: resolvedDetectedLang,
        };
        setMessages(prev => [...prev, aiMessage]);

        // VOICE-FOR-VOICE, CHAT-FOR-CHAT RULE:
        if (queryWasVoice) {
          // In Voice Mode: Speak and continue looping if not ready to book
          // Pass resolvedDetectedLang so speak() uses the correct language voice
          speak(dynamicAnnouncement, resolvedDetectedLang, () => {
            if (!validatedReadyToBook) {
              // Automatically restart listening for hands-free two-way conversations (Continuous Voice loop)
              if (isVoiceMode) {
                startListening();
              }
            } else {
              // Transition to Booking screen since passenger wants a cab
              setIsPreparingJourney(true);
              setTimeout(() => {
                setIsProcessing(false);
                setIsPreparingJourney(false);
                setIsVoiceMode(false);
                let navUrl = `/booking?drop=${encodeURIComponent(drop || '')}`;
                if (pickup) navUrl += `&pickup=${encodeURIComponent(pickup)}`;
                if (passengers > 1) navUrl += `&passengers=${passengers}`;
                if (luggage > 0) navUrl += `&luggage=${luggage}`;
                if (vehicleType && vehicleType !== 'any') navUrl += `&vehicleType=${vehicleType}`;
                if (preference && preference !== 'any') navUrl += `&preference=${preference}`;
                if (detectedLanguage) navUrl += `&detectedLanguage=${detectedLanguage}`;
                
                if (isConfirming) {
                  navUrl += `&autoConfirm=true`;
                }
                
                navigate(navUrl);
              }, 2500);
            }
          });
        } else {
          // In Text Mode: Do NOT speak back, just display bubble. 
          // If ready to book, navigate after a short visual reading pause
          if (validatedReadyToBook) {
            setIsPreparingJourney(true);
            setTimeout(() => {
              setIsProcessing(false);
              setIsPreparingJourney(false);
              let navUrl = `/booking?drop=${encodeURIComponent(drop || '')}`;
              if (pickup) navUrl += `&pickup=${encodeURIComponent(pickup)}`;
              if (passengers > 1) navUrl += `&passengers=${passengers}`;
              if (luggage > 0) navUrl += `&luggage=${luggage}`;
              if (vehicleType && vehicleType !== 'any') navUrl += `&vehicleType=${vehicleType}`;
              if (preference && preference !== 'any') navUrl += `&preference=${preference}`;
              if (detectedLanguage) navUrl += `&detectedLanguage=${detectedLanguage}`;
              
              if (isConfirming) {
                navUrl += `&autoConfirm=true`;
              }
              
              navigate(navUrl);
            }, 3500);
          }
        }
        return;
      } else if (!resData.success) {
        // If the backend explicitly returns failure (e.g., API key missing or Rate Limit 429), let the AI announce it
        const errorMessage = resData.data?.dynamicAnnouncement || resData.message || "I am currently experiencing an error connecting to my core brain.";
        const errorAiMessage: Message = { id: (Date.now() + 1).toString(), sender: 'ai', text: errorMessage };
        setMessages(prev => [...prev, errorAiMessage]);
        
        if (queryWasVoice) {
          speak(errorMessage, spokenLanguage, () => {
             if (isVoiceMode) startListening();
          });
        }
        return; // Prevent fallback from running if it's a backend configuration error
      }
    } catch (err) {
      console.error('AI query processing failed, using fallback parser:', err);
    }

    // FALLBACK: release guard on error too
    setIsProcessing(false);
    isProcessingRef.current = false;
    const parsed = parseVoiceQuery(query);
    
    const isConfirmingFallback = /\b(confirm|yes|book it|book this|proceed|done)\b/i.test(query);
    const hasBookingIntent = query.toLowerCase().match(/\b(book|taxi|cab|ride|confirm|reserve|find me|get me)\b/i);
    const shouldRedirect = !!parsed.drop && !!hasBookingIntent && (!isVoiceMode || isConfirmingFallback);

    let reply = "";
    if (shouldRedirect) {
      if (spokenLanguage === 'hi') {
        reply = `आपकी यात्रा तैयार की जा रही है`;
        if (parsed.pickup && parsed.drop) reply += ` ${parsed.pickup} से ${parsed.drop} तक`;
        else if (parsed.drop) reply += ` ${parsed.drop} तक`;
      } else if (spokenLanguage === 'mr') {
        reply = `तुमचा प्रवास तयार करत आहे`;
        if (parsed.pickup && parsed.drop) reply += ` ${parsed.pickup} वरून ${parsed.drop} पर्यंत`;
        else if (parsed.drop) reply += ` ${parsed.drop} पर्यंत`;
      } else {
        reply = `Preparing your journey`;
        if (parsed.pickup && parsed.drop) reply += ` from ${parsed.pickup} to ${parsed.drop}`;
        else if (parsed.drop) reply += ` to ${parsed.drop}`;
      }
      reply += ".";
    } else {
      if (spokenLanguage === 'hi') {
        reply = parsed.drop 
          ? `मैं समझ सकती हूँ कि आप ${parsed.drop} जाना चाहते हैं। जब आप तैयार हों, मुझे बता दीजिएगा और मैं आपके लिए कैब ढूँढ दूँगी! क्या आप अभी बुकिंग करना चाहेंगे?`
          : `नमस्ते! मैं आपकी किस प्रकार सहायता कर सकती हूँ? क्या आप किसी यात्रा के बारे में बात करना चाहते हैं?`;
      } else if (spokenLanguage === 'mr') {
        reply = parsed.drop 
          ? `मला समजले की तुम्हाला ${parsed.drop} ला जायचे आहे. तुम्ही तयार असाल तेव्हा मला सांगा, मी तुमच्यासाठी कॅब शोधून देईन! तुम्हाला आता बुकिंग करायचे आहे का?`
          : `नमस्कार! मी तुम्हाला कशी मदत करू शकते? तुम्हाला प्रवासाविषयी काही विचारायचे आहे का?`;
      } else {
        reply = parsed.drop
          ? `I understand you're interested in traveling to ${parsed.drop}. Whenever you are ready, just let me know to find you a cab! Would you like to search for rides now?`
          : `Hello! I'm here to chat or help you plan. What's on your mind today?`;
      }
    }

    const aiFallbackMessage: Message = { id: (Date.now() + 1).toString(), sender: 'ai', text: reply };
    setMessages(prev => [...prev, aiFallbackMessage]);

    if (queryWasVoice) {
      speak(reply, spokenLanguage, () => {
        if (shouldRedirect) {
          setIsPreparingJourney(true);
          setTimeout(() => {
            setIsProcessing(false);
            setIsPreparingJourney(false);
            setIsVoiceMode(false);
            let navUrl = `/booking?drop=${encodeURIComponent(parsed.drop)}`;
            if (parsed.pickup) navUrl += `&pickup=${encodeURIComponent(parsed.pickup)}`;
            if (parsed.passengers > 1) navUrl += `&passengers=${parsed.passengers}`;
            if (parsed.luggage > 0) navUrl += `&luggage=${parsed.luggage}`;
            if (parsed.vehicleType !== 'any') navUrl += `&vehicleType=${parsed.vehicleType}`;
            if (isConfirmingFallback) navUrl += `&autoConfirm=true`;
            navigate(navUrl);
          }, 1500);
        } else {
          if (isVoiceMode) startListening();
        }
      });
    } else {
      if (shouldRedirect) {
        setIsPreparingJourney(true);
        setTimeout(() => {
          setIsProcessing(false);
          setIsPreparingJourney(false);
          let navUrl = `/booking?drop=${encodeURIComponent(parsed.drop)}`;
          if (parsed.pickup) navUrl += `&pickup=${encodeURIComponent(parsed.pickup)}`;
          if (parsed.passengers > 1) navUrl += `&passengers=${parsed.passengers}`;
          if (parsed.luggage > 0) navUrl += `&luggage=${parsed.luggage}`;
          if (parsed.vehicleType !== 'any') navUrl += `&vehicleType=${parsed.vehicleType}`;
          if (isConfirmingFallback) navUrl += `&autoConfirm=true`;
          navigate(navUrl);
        }, 3000);
      }
    }
  };

  const handleSend = () => {
    processQuery(inputText);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setIsAttachmentMenuOpen(false);
    }
    event.target.value = '';
  };

  const defaultSuggestions = [
    { icon: Plane, label: "Book a ride to the Airport" },
    { icon: MapPin, label: "Plan an outstation trip to Pune" },
    { icon: Calendar, label: "Schedule a pickup for tomorrow" },
    { icon: Clock, label: "Rent a car for 8 hours" }
  ];

  const firstName = user?.profile?.firstName || 'Traveller';
  const currentSpokenLangObj = SPOKEN_LANGUAGES.find(l => l.code === spokenLanguage) || SPOKEN_LANGUAGES[0];
  const lastAiMessage = [...messages].reverse().find(m => m.sender === 'ai');

  return (
    <div className="min-h-screen bg-muted dark:bg-[#050505] flex flex-col justify-center items-center px-4 overflow-hidden relative transition-colors duration-500">
      
      {/* Background ambient lighting */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            opacity: [0.1, 0.15, 0.1] 
          }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[20%] left-[30%] w-[500px] h-[500px] bg-primary rounded-full mix-blend-screen filter blur-[150px]" 
        />
        <motion.div 
          animate={{ 
            scale: [1, 1.3, 1],
            opacity: [0.05, 0.1, 0.05] 
          }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          className="absolute bottom-[20%] right-[30%] w-[600px] h-[600px] bg-yellow-400 dark:bg-emerald rounded-full mix-blend-screen filter blur-[150px]" 
        />
      </div>

      <div className="w-full max-w-3xl z-10 flex flex-col items-center">




        <AnimatePresence mode="wait">
          {isVoiceMode ? (
            <motion.div
              key="voicemode"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-0 z-[100] bg-muted dark:bg-[#131314] flex flex-col items-center p-4 sm:p-6 pt-16 sm:pt-24 md:pt-32 transition-colors duration-500"
            >
              <div className="flex-1 flex flex-col items-center w-full max-w-3xl">
                

                {/* Speech Text Container with proper HCI layout boundaries */}
                <div className="w-full flex-1 min-h-[100px] max-h-[30vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] flex flex-col items-center justify-center px-4 mb-4 sm:mb-6">
                  <h2 className="font-serif text-lg sm:text-xl md:text-2xl text-black dark:text-white text-center transition-colors duration-300 py-2 leading-snug max-w-4xl mx-auto">
                    {isProcessing ? (
                      <span className="text-primary animate-pulse">Thinking...</span>
                    ) : inputText ? (
                      <span className="text-black dark:text-white">{inputText}</span>
                    ) : lastAiMessage ? (
                      <span className="text-black dark:text-white">{lastAiMessage.text}</span>
                    ) : (
                      ""
                    )}
                  </h2>
                </div>
                
                <div 
                  className="relative w-36 h-36 sm:w-44 sm:h-44 md:w-56 md:h-56 flex items-center justify-center mb-4 sm:mb-8 md:mb-12 flex-shrink-0 cursor-pointer"
                  onClick={handleMicClick}
                  onMouseEnter={() => setIsSphereHovered(true)}
                  onMouseLeave={() => setIsSphereHovered(false)}
                >
                  <AIParticleSphere 
                    isSpeaking={isActiveVoice || isAiSpeaking || ttsService.getSpeakingState()} 
                    isMicActive={isMicActive || isListening}
                    voiceIntensity={userVoiceIntensity}
                    isHovered={isSphereHovered} 
                  />
                </div>

                {/* ── Socket Connection Status Indicator ── */}
                <div className="flex items-center gap-2 mb-3">
                  <div className={`w-2 h-2 rounded-full transition-all duration-500 ${
                    isLiveConnected 
                      ? 'bg-green-600 dark:bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)] animate-pulse' 
                      : 'bg-green-600 dark:bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.8)] animate-pulse opacity-70'
                  }`} />
                  <span className={`text-xs font-medium transition-colors duration-300 ${
                    isLiveConnected 
                      ? 'text-green-600 dark:text-green-400' 
                      : 'text-green-600 dark:text-green-400 opacity-70'
                  }`}>
                    {isLiveConnected ? 'AI Connected' : 'Connecting...'}
                  </span>
                </div>

                <div className="text-lg font-medium mb-8 transition-colors duration-300">
                  {isMicActive || isListening ? (
                    <span className="text-primary">Say something...</span>
                  ) : (
                    <span className="text-black dark:text-white opacity-70">Muted</span>
                  )}
                </div>

                <div className="flex items-center gap-6 mt-auto mb-4 sm:mb-8 md:mb-10">
                  <button 
                    onClick={() => {
                       setIsVoiceMode(false);
                       if (isListening) {
                         try { (recognitionRef.current as {stop?: () => void})?.stop?.(); } catch (err) { console.error(err); }
                         setIsListening(false);
                         ttsService.cancel();
                         setSpeakingMsgId(null);
                       }
                       if (isMicActive) {
                         stopMic();
                       }
                       if (silenceSubmitTimeoutRef.current) clearTimeout(silenceSubmitTimeoutRef.current);
                    }}
                    className="w-14 h-14 rounded-full bg-border dark:bg-white/5 flex items-center justify-center hover:bg-muted-foreground/20 dark:hover:bg-white/10 transition-colors text-foreground dark:text-white"
                  >
                    <X className="h-6 w-6" />
                  </button>
                  <button 
                    onClick={() => {
                      // Toggle mic based on current state
                      if (isMicActive || isListening) {
                        stopMic();
                        try { (recognitionRef.current as {stop?: () => void})?.stop?.(); setIsListening(false); } catch (e) {}
                      } else {
                        startMic();
                        handleMicClick(); // Fallback legacy
                      }
                    }}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${
                      isMicActive || isListening ? 'bg-primary text-[#131314]' : 'bg-border dark:bg-white/5 text-foreground dark:text-white hover:bg-muted-foreground/20 dark:hover:bg-white/10'
                    }`}
                  >
                    {isMicActive || isListening ? <Mic className="h-6 w-6" /> : <MicOff className="h-6 w-6" />}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : !isPreparingJourney ? (
            <motion.div
              key="landing"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="w-full"
            >
              {/* CHAT MESSAGING INTERFACE THREAD (Shown when messages exist) */}
              <div className="w-full">
                {messages.length === 0 ? (
                  <h1 className="text-4xl md:text-5xl font-display font-medium text-foreground dark:text-white text-center mb-10 tracking-tight">
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-yellow-400 dark:via-emerald to-primary animate-gradient-x">
                      Hi {firstName},
                    </span>
                    <br />
                    <span className="text-foreground/90 dark:text-white/90">{t('ai_title')}</span>
                  </h1>
                ) : (
                  <div className="w-full flex flex-col p-4 mb-6 rounded-3xl bg-card/45 backdrop-blur-xl border border-border dark:border-white/5 h-[48vh] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    <div className="space-y-4">
                      {messages.map((msg) => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className={`flex w-full ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[75%] rounded-[24px] px-5 py-3.5 shadow-md flex flex-col ${
                            msg.sender === 'user' 
                              ? 'bg-gradient-to-r from-primary to-yellow-500 dark:to-emerald text-white rounded-tr-none' 
                              : 'bg-card border border-border dark:border-white/10 text-foreground dark:text-white/90 rounded-tl-none'
                          }`}>
                            {msg.sender === 'ai' && (
                              <div className="flex items-center gap-1.5 text-xs text-primary font-bold tracking-wider uppercase mb-1">
                                <Sparkles className="h-3 w-3 fill-primary/20" />
                                Personalized AI Concierge
                              </div>
                            )}
                            <p className="text-base font-body leading-relaxed whitespace-pre-line">{msg.text}</p>
                            
                            {msg.sender === 'ai' && (
                              <button 
                                onClick={() => {
                                  if (speakingMsgId === msg.id) {
                                    // Stop current playback
                                    ttsService.cancel();
                                    setSpeakingMsgId(null);
                                  } else {
                                    // Use the language Gemini detected for THIS message,
                                    // not the global spokenLanguage (which may be 'auto').
                                    const readAloudLang = msg.detectedLang || (spokenLanguage !== 'auto' ? spokenLanguage : 'en');
                                    speak(msg.text, readAloudLang, undefined, msg.id);
                                  }
                                }}
                                className={`flex items-center gap-1.5 mt-3 text-xs font-semibold transition-colors ${
                                  speakingMsgId === msg.id
                                    ? 'text-primary animate-pulse'
                                    : 'text-muted-foreground hover:text-foreground'
                                }`}
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                                {speakingMsgId === msg.id ? 'Speaking...' : 'Read aloud'}
                              </button>
                            )}

                            {msg.sender === 'user' && (
                              <button 
                                onClick={() => setInputText(msg.text)} 
                                className="flex items-center gap-1.5 mt-2 pt-2 border-t border-white/20 text-xs font-medium text-white/80 hover:text-white transition-colors"
                              >
                                <Edit2 className="h-3 w-3" />
                                Edit
                              </button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                      {isProcessing && !isPreparingJourney && (
                        <motion.div
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="flex w-full justify-start"
                        >
                          <div className="max-w-[75%] rounded-[24px] px-5 py-3.5 shadow-md flex flex-col bg-card border border-border dark:border-white/10 text-foreground dark:text-white/90 rounded-tl-none">
                            <div className="flex items-center gap-1.5 text-xs text-primary font-bold tracking-wider uppercase mb-1">
                              <Sparkles className="h-3 w-3 fill-primary/20" />
                              Personalized AI Concierge
                            </div>
                            <div className="flex items-center h-6 space-x-1.5 mt-1 ml-1">
                              <motion.div className="w-1.5 h-1.5 bg-muted-foreground rounded-full" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0 }} />
                              <motion.div className="w-1.5 h-1.5 bg-muted-foreground rounded-full" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }} />
                              <motion.div className="w-1.5 h-1.5 bg-muted-foreground rounded-full" animate={{ y: [0, -4, 0] }} transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }} />
                            </div>
                          </div>
                        </motion.div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  </div>
                )}
              </div>

              {/* The Input Container */}
              <div className="relative w-full mb-10">
                {/* Voice Style Selector */}
                <div className="flex justify-end mb-3">
                   <div className="relative z-50">
                      <div 
                        className="relative bg-card dark:bg-[#1e1e1f] border border-border dark:border-white/10 rounded-full px-3 py-1.5 flex items-center gap-2 transition-colors hover:bg-muted dark:hover:bg-white/5 cursor-pointer" 
                        onClick={() => setIsStyleDropdownOpen(!isStyleDropdownOpen)}
                      >
                          {speakingStyle === 'Professional' && <Briefcase className="h-3.5 w-3.5 text-primary" />}
                          {speakingStyle === 'Casual' && <Coffee className="h-3.5 w-3.5 text-orange-400" />}
                          {speakingStyle === 'Cool dude' && <Zap className="h-3.5 w-3.5 text-yellow-400" />}
                          <span className="text-xs font-medium text-foreground dark:text-white/90 capitalize">{speakingStyle}</span>
                          <ChevronDown className={`h-3 w-3 text-muted-foreground transition-transform duration-300 ${isStyleDropdownOpen ? 'rotate-180' : ''}`} />
                      </div>

                      <AnimatePresence>
                        {isStyleDropdownOpen && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95 }}
                            transition={{ duration: 0.15 }}
                            className="absolute right-0 top-full mt-2 w-40 bg-card dark:bg-[#1e1e1f] border border-border dark:border-white/10 rounded-2xl shadow-xl overflow-hidden z-50"
                          >
                            <div className="flex flex-col py-1.5">
                              <button 
                                onClick={() => { setSpeakingStyle('Professional'); setIsStyleDropdownOpen(false); }} 
                                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors text-left w-full ${speakingStyle === 'Professional' ? 'bg-primary/10 text-primary' : 'text-foreground dark:text-white/80 hover:bg-muted dark:hover:bg-white/5'}`}
                              >
                                <Briefcase className={`h-4 w-4 ${speakingStyle === 'Professional' ? 'text-primary' : 'text-muted-foreground'}`} />
                                Professional
                              </button>
                              <button 
                                onClick={() => { setSpeakingStyle('Casual'); setIsStyleDropdownOpen(false); }} 
                                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors text-left w-full ${speakingStyle === 'Casual' ? 'bg-orange-500/10 text-orange-500 dark:text-orange-400' : 'text-foreground dark:text-white/80 hover:bg-muted dark:hover:bg-white/5'}`}
                              >
                                <Coffee className={`h-4 w-4 ${speakingStyle === 'Casual' ? 'text-orange-500 dark:text-orange-400' : 'text-muted-foreground'}`} />
                                Casual
                              </button>
                              <button 
                                onClick={() => { setSpeakingStyle('Cool dude'); setIsStyleDropdownOpen(false); }} 
                                className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-colors text-left w-full ${speakingStyle === 'Cool dude' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' : 'text-foreground dark:text-white/80 hover:bg-muted dark:hover:bg-white/5'}`}
                              >
                                <Zap className={`h-4 w-4 ${speakingStyle === 'Cool dude' ? 'text-yellow-600 dark:text-yellow-400' : 'text-muted-foreground'}`} />
                                Cool Dude
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                   </div>
                </div>

                <div className="relative group w-full">
                  {selectedFile && (
                    <div className="absolute -top-12 left-2 flex items-center gap-2 bg-card border border-border dark:border-white/10 px-3 py-1.5 rounded-full shadow-md z-10">
                      <Paperclip className="h-4 w-4 text-primary" />
                      <span className="text-sm text-foreground dark:text-white/80 max-w-[200px] truncate">{selectedFile.name}</span>
                      <button onClick={() => setSelectedFile(null)} className="text-muted-foreground hover:text-red-500 transition-colors ml-1">
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                  <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={handleFileSelect} />
                  <input type="file" ref={fileInputRef} className="hidden" accept="*" onChange={handleFileSelect} />

                <div className="relative w-full p-[2px] mb-10">
                  {/* The spinning gradient layer container with overflow-hidden to crop the gradient into a rounded rectangle */}
                  <div className="absolute inset-0 rounded-[32px] overflow-hidden pointer-events-none">
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] aspect-square bg-[conic-gradient(from_0deg,transparent_0_315deg,#4285f4_325deg,#ea4335_340deg,#fbbc05_350deg,#34a853_360deg)] animate-[spin_5s_linear_infinite] transition-opacity duration-700 pointer-events-none ${(showGradient || isListening) ? 'opacity-100' : 'opacity-0'}`} />
                  </div>
                  
                  {/* The actual input container (covers the center, leaving only the 2px border) */}
                  <div className="relative flex items-center bg-card dark:bg-[#1e1e1f] rounded-[30px] p-2 pl-4 pr-3 shadow-xl dark:shadow-2xl min-h-[64px] z-10">
                  <div className="relative">
                    <button 
                      onClick={() => setIsAttachmentMenuOpen(!isAttachmentMenuOpen)}
                      className="p-2 text-muted-foreground dark:text-white/50 hover:text-foreground dark:hover:text-white/90 transition-colors rounded-full hover:bg-muted dark:hover:bg-white/5"
                    >
                      <Plus className="h-6 w-6" />
                    </button>
                    
                    <AnimatePresence>
                      {isAttachmentMenuOpen && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="absolute bottom-full left-0 mb-2 w-56 bg-card dark:bg-[#1e1e1f] border border-border dark:border-white/10 rounded-2xl shadow-xl overflow-hidden z-50"
                        >
                          <div className="flex flex-col py-2">
                            <button onClick={() => photoInputRef.current?.click()} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground dark:text-white/90 hover:bg-muted dark:hover:bg-white/5 transition-colors text-left w-full">
                              <Paperclip className="h-4 w-4 text-muted-foreground dark:text-white/60" />
                              Add photos
                            </button>
                            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground dark:text-white/90 hover:bg-muted dark:hover:bg-white/5 transition-colors text-left w-full">
                              <CloudUpload className="h-4 w-4 text-muted-foreground dark:text-white/60" />
                              Add files from cloud
                            </button>
                            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-foreground dark:text-white/90 hover:bg-muted dark:hover:bg-white/5 transition-colors text-left w-full">
                              <FilePlus className="h-4 w-4 text-muted-foreground dark:text-white/60" />
                              Add files
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                  
                  <input 
                    type="text"
                    value={inputText}
                    onFocus={triggerGradient}
                    onClick={triggerGradient}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        handleSend();
                      }
                    }}
                    placeholder={isListening ? t('ai_microphone') : t('ai_placeholder')}
                    className="flex-1 bg-transparent border-none focus:outline-none focus:ring-0 text-foreground dark:text-white text-lg font-body px-4 placeholder:text-muted-foreground dark:placeholder:text-white/30 h-full py-3"
                  />
                  
                  <div className="flex items-center gap-1">
                    {inputText.trim() ? (
                      <motion.button 
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        onClick={handleSend}
                        className="p-3 bg-primary text-primary-foreground rounded-full transition-all hover:opacity-90 shadow-md"
                      >
                        <Send className="h-5 w-5" />
                      </motion.button>
                    ) : (
                      <>
                        <button 
                          type="button"
                          onClick={handleMicDictation}
                          className={`p-3 rounded-full transition-all duration-300 ${
                            isListening 
                              ? 'bg-red-500/10 dark:bg-red-500/20 text-red-500 dark:text-red-400 animate-pulse' 
                              : 'text-muted-foreground dark:text-white/60 hover:text-foreground dark:hover:text-white hover:bg-muted dark:hover:bg-white/5'
                          }`}
                          title={isListening ? "Listening... click to stop" : "Dictate text"}
                        >
                          <Mic className="h-5 w-5" />
                        </button>
                        
                        <div className="relative p-[2px] rounded-full overflow-hidden ml-1 group">
                          {/* The spinning gradient layer shown only on group-hover */}
                          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200%] aspect-square bg-[conic-gradient(from_0deg,transparent_0_315deg,#4285f4_325deg,#ea4335_340deg,#fbbc05_350deg,#34a853_360deg)] animate-[spin_5s_linear_infinite] transition-opacity duration-300 pointer-events-none opacity-0 group-hover:opacity-100" />
                          
                          <button 
                            type="button"
                            onClick={() => setIsVoiceMode(true)}
                            className="relative flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 bg-[#f1f5f9] dark:bg-[#2a2a2b] text-foreground dark:text-white hover:bg-[#e2e8f0] dark:hover:bg-[#353536] border border-border/50 dark:border-white/5 group-hover:border-transparent z-10"
                            title="Enter Live Voice Mode"
                          >
                            <AudioLines className="h-4 w-4" />
                            <span className="font-medium text-sm">Voice</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                </div>
              </div>
              </div>

              {/* Suggestion Chips (Only show if chat hasn't started to avoid clutter) */}
              {messages.length === 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 w-full max-w-4xl mx-auto">
                  {defaultSuggestions.map((suggestion, i) => (
                    <motion.button
                      key={i}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 + (i * 0.1) }}
                      onClick={() => processQuery(suggestion.label)}
                      className="flex flex-col bg-card dark:bg-[#1e1e1f] border border-border dark:border-white/5 hover:border-primary/30 dark:hover:border-white/15 p-4 rounded-2xl hover:shadow-md dark:hover:bg-white/5 transition-all text-left h-full group"
                    >
                      <suggestion.icon className="h-6 w-6 text-primary mb-3 opacity-80 group-hover:opacity-100 transition-opacity" />
                      <span className="text-muted-foreground dark:text-white/70 text-sm font-body font-medium leading-snug group-hover:text-foreground dark:group-hover:text-white/90 transition-colors">
                        {suggestion.label}
                      </span>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center text-center space-y-6"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-primary/30 blur-2xl rounded-full animate-pulse" />
                <div className="h-20 w-20 bg-gradient-to-tr from-primary to-yellow-400 dark:to-emerald rounded-3xl flex items-center justify-center relative shadow-2xl animate-bounce">
                  <Car className="h-10 w-10 text-white" />
                </div>
              </div>
              <h2 className="text-2xl font-display font-semibold text-foreground dark:text-white">
                Preparing your journey...
              </h2>
              <p className="text-muted-foreground dark:text-white/50 font-body">Matching with premium drivers</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

    </div>
  );
};

export default AIHome;
