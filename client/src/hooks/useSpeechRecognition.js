import { useState, useRef, useEffect, useCallback } from 'react';

export const useSpeechRecognition = (language = 'en-US') => {
  const SpeechRecognitionAPI =
    typeof window !== 'undefined'
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionAPI);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const shouldBeListeningRef = useRef(false);

  const cleanup = useCallback(() => {
    shouldBeListeningRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  const startListening = useCallback(() => {
    if (!SpeechRecognitionAPI) {
      setError('Speech Recognition is not supported in this browser. Please use the text fallback.');
      return;
    }
    setError(null);

    if (recognitionRef.current) {
      cleanup();
    }

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = language === 'hi-IN' ? 'hi-IN' : 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalChunk = '';
      let interimChunk = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        if (res.isFinal) {
          finalChunk += res[0].transcript + ' ';
        } else {
          interimChunk += res[0].transcript;
        }
      }
      if (finalChunk) {
        setTranscript((prev) => `${prev} ${finalChunk}`.trim());
      }
      setInterimTranscript(interimChunk);
    };

    recognition.onerror = (event) => {
      if (event.error === 'no-speech' || event.error === 'aborted') return;
      setError(`Voice recognition issue (${event.error}). You can type in the text fallback anytime.`);
      shouldBeListeningRef.current = false;
      setIsListening(false);
    };

    recognition.onend = () => {
      if (shouldBeListeningRef.current) {
        try {
          recognition.start();
        } catch {
          shouldBeListeningRef.current = false;
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    recognitionRef.current = recognition;
    shouldBeListeningRef.current = true;
    try {
      recognition.start();
      setIsListening(true);
    } catch (err) {
      setError(err.message);
      shouldBeListeningRef.current = false;
      setIsListening(false);
    }
  }, [SpeechRecognitionAPI, cleanup, language]);

  const stopListening = useCallback(() => {
    cleanup();
  }, [cleanup]);

  const resetTranscript = useCallback(() => {
    setTranscript('');
    setInterimTranscript('');
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    combinedTranscript: `${transcript} ${interimTranscript}`.trim(),
    setTranscript,
    error,
    startListening,
    stopListening,
    resetTranscript,
  };
};
