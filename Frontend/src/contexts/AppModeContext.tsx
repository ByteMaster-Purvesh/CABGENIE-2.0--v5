import React, { createContext, useContext, useState, ReactNode, useEffect, useRef } from 'react';
import { useLanguage } from './LanguageContext';

type AppMode = 'traditional' | 'ai';

interface AppModeContextType {
  mode: AppMode;
  toggleMode: () => void;
  setMode: (mode: AppMode) => void;
  isMuted: boolean;
  toggleMute: () => void;
}

const AppModeContext = createContext<AppModeContextType | undefined>(undefined);

// Helper to generate dynamic voice descriptions.
// Future note: You can replace this logic with an async call to an LLM.
export const getModeAnnouncement = (mode: AppMode, language: string = 'en') => {
  if (mode === 'ai') {
    if (language === 'hi') {
      const hiDescriptions = [
        "सिस्टम एआई मोड में है। आप कैब बुक करने के लिए अपनी आवाज़ का उपयोग कर सकते हैं।",
        "एआई मोड सक्रिय है। बस अपनी मंजिल बताएं, और मैं बुकिंग कर दूंगी।",
      ];
      return hiDescriptions[Math.floor(Math.random() * hiDescriptions.length)];
    } else if (language === 'mr') {
      const mrDescriptions = [
        "सिस्टम एआय मोडमध्ये आहे. तुम्ही कॅब बुक करण्यासाठी तुमच्या आवाजाचा वापर करू शकता.",
        "एआय मोड सक्रिय आहे. फक्त तुमचे ठिकाण सांगा, आणि मी बुकिंग करेन.",
      ];
      return mrDescriptions[Math.floor(Math.random() * mrDescriptions.length)];
    } else {
      const aiDescriptions = [
        "System is in AI mode. You can use your voice to effortlessly book cabs and plan your trips.",
        "AI mode activated. Just speak your destination and preferences, and I'll handle the booking.",
      ];
      return aiDescriptions[Math.floor(Math.random() * aiDescriptions.length)];
    }
  } else {
    if (language === 'hi') {
      const hiDescriptions = [
        "सिस्टम स्टैंडर्ड मोड में है। आप क्लासिक इंटरफेस का उपयोग कर सकते हैं।",
        "स्टैंडर्ड मोड सक्रिय है।",
      ];
      return hiDescriptions[Math.floor(Math.random() * hiDescriptions.length)];
    } else if (language === 'mr') {
      const mrDescriptions = [
        "सिस्टम स्टँडर्ड मोडमध्ये आहे. तुम्ही क्लासिक इंटरफेस वापरू शकता.",
        "स्टँडर्ड मोड सक्रिय आहे.",
      ];
      return mrDescriptions[Math.floor(Math.random() * mrDescriptions.length)];
    } else {
      const traditionalDescriptions = [
        "System is in Standard mode. You can manually browse and book your rides using our classic interface. Note that AI mode is available to provide voice-based interaction and ease to find the most reliable cab for you from available active ones.",
        "Standard mode activated. Explore our services step by step. Try our AI mode for voice-based interaction to effortlessly find the best cab for you.",
      ];
      return traditionalDescriptions[Math.floor(Math.random() * traditionalDescriptions.length)];
    }
  }
};

const speakAnnouncement = (text: string, isMuted: boolean, language: string = 'en') => {
  if (isMuted || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = window.speechSynthesis.getVoices();
  const langPrefix = language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';
  
  const targetVoices = voices.filter(v => v.lang.startsWith(langPrefix));
  const selectedVoice = targetVoices.find(v => v.name.includes('Female') || v.name.includes('Google') || v.name.includes('Samantha') || v.name.includes('Zira')) || targetVoices[0];
  
  if (selectedVoice) utterance.voice = selectedVoice;
  utterance.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-US';
  utterance.pitch = 1.0;
  utterance.rate = 1.0;
  
  window.speechSynthesis.speak(utterance);
};

export const AppModeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [mode, setMode] = useState<AppMode>('traditional');
  const [isMuted, setIsMuted] = useState(false);
  const { language } = useLanguage();
  const isMutedRef = useRef(isMuted);
  const languageRef = useRef(language);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  const prevMode = useRef(mode);
  useEffect(() => {
    if (prevMode.current !== mode) {
      prevMode.current = mode;
      speakAnnouncement(getModeAnnouncement(mode, languageRef.current), isMutedRef.current, languageRef.current);
    }
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => (prev === 'traditional' ? 'ai' : 'traditional'));
  };

  const toggleMute = () => {
    if (!isMuted) window.speechSynthesis?.cancel();
    setIsMuted(!isMuted);
  };

  return (
    <AppModeContext.Provider value={{ mode, toggleMode, setMode, isMuted, toggleMute }}>
      {children}
    </AppModeContext.Provider>
  );
};

export const useAppMode = () => {
  const context = useContext(AppModeContext);
  if (context === undefined) {
    throw new Error('useAppMode must be used within an AppModeProvider');
  }
  return context;
};
