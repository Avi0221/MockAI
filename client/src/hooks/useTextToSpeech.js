import { useState, useEffect, useCallback, useRef } from 'react';

export const useTextToSpeech = (language = 'en-US') => {
  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const utteranceRef = useRef(null);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, [isSupported]);

  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  const speak = useCallback(
    (text, onEndCallback) => {
      if (!isSupported || !text) {
        if (onEndCallback) onEndCallback();
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const targetLang = language === 'hi-IN' ? 'hi-IN' : 'en-US';
      utterance.lang = targetLang;
      utterance.rate = 0.98;
      utterance.pitch = 1;

      const voices = window.speechSynthesis.getVoices();
      const exactVoice = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
      const prefixVoice = voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase())
      );
      if (exactVoice || prefixVoice) {
        utterance.voice = exactVoice || prefixVoice;
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (onEndCallback) onEndCallback();
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        if (onEndCallback) onEndCallback();
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, language]
  );

  return { isSupported, isSpeaking, speak, stop };
};
