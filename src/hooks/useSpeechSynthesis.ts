import { useCallback, useEffect, useState } from 'react';

export interface UseSpeechSynthesisResult {
  isSupported: boolean;
  isSpeaking: boolean;
  speechError: string | null;
  speak: (text: string) => void;
  stop: () => void;
}

export function useSpeechSynthesis(): UseSpeechSynthesisResult {
  const [isSupported] = useState<boolean>(() => {
    return (
      typeof window !== 'undefined' &&
      'speechSynthesis' in window &&
      typeof SpeechSynthesisUtterance !== 'undefined'
    );
  });
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const stop = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) {
        return;
      }

      if (!isSupported) {
        setSpeechError(
          'Browser speech playback is not supported in this browser.'
        );
        return;
      }

      setSpeechError(null);
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'en-IN';
      utterance.rate = 0.95;

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((voice) => voice.lang.toLowerCase() === 'en-in') ??
        voices.find((voice) => voice.lang.toLowerCase().startsWith('en'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
      };
      utterance.onend = () => {
        setIsSpeaking(false);
      };
      utterance.onerror = (event) => {
        setIsSpeaking(false);
        if (event.error !== 'interrupted' && event.error !== 'canceled') {
          setSpeechError(
            'Could not play the English audio in this browser. Please try again.'
          );
        }
      };

      window.speechSynthesis.speak(utterance);
    },
    [isSupported]
  );

  return {
    isSupported,
    isSpeaking,
    speechError,
    speak,
    stop,
  };
}
