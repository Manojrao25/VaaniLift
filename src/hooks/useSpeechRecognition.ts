import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechLocale } from '../types/practice';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
  message?: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

type WindowWithSpeechRecognition = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as WindowWithSpeechRecognition;
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function appendSegment(existing: string, addition: string): string {
  const trimmedAddition = addition.trim();
  if (!trimmedAddition) {
    return existing;
  }
  if (!existing) {
    return trimmedAddition;
  }
  return `${existing} ${trimmedAddition}`;
}

export interface UseSpeechRecognitionResult {
  isSupported: boolean;
  isRequestingPermission: boolean;
  isListening: boolean;
  transcript: string;
  interimTranscript: string;
  error: string | null;
  startListening: () => Promise<void>;
  stopListening: () => void;
  cancelListening: () => void;
  clearTranscript: () => void;
  setTranscript: (value: string) => void;
}

export function useSpeechRecognition(
  locale: SpeechLocale
): UseSpeechRecognitionResult {
  const [isSupported] = useState<boolean>(
    () => getSpeechRecognitionConstructor() !== null
  );
  const [isRequestingPermission, setIsRequestingPermission] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscriptState] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const hasDetectedSpeechRef = useRef(false);
  const hasErrorRef = useRef(false);
  const manualStopRef = useRef(false);
  const sessionTokenRef = useRef(0);

  const abortActiveRecognition = useCallback(() => {
    sessionTokenRef.current += 1;
    if (recognitionRef.current) {
      manualStopRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors during cleanup
      }
      recognitionRef.current = null;
    }
    interimTranscriptRef.current = '';
    setIsRequestingPermission(false);
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  useEffect(() => {
    abortActiveRecognition();
    setError(null);
  }, [locale, abortActiveRecognition]);

  useEffect(() => {
    return () => {
      abortActiveRecognition();
    };
  }, [abortActiveRecognition]);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        setInterimTranscript('');
      }
    } else {
      sessionTokenRef.current += 1;
      setIsRequestingPermission(false);
      setIsListening(false);
    }
  }, []);

  const clearTranscript = useCallback(() => {
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    setTranscriptState('');
    setInterimTranscript('');
    setError(null);
  }, []);

  const setTranscript = useCallback((value: string) => {
    finalTranscriptRef.current = value;
    setTranscriptState(value);
  }, []);

  const startListening = useCallback(async () => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setError(
        'Speech recognition is not supported in this browser. Please use the text box below as a fallback.'
      );
      return;
    }

    if (isListening || isRequestingPermission) {
      return;
    }

    const activeToken = ++sessionTokenRef.current;

    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';
    hasDetectedSpeechRef.current = false;
    hasErrorRef.current = false;
    manualStopRef.current = false;
    setTranscriptState('');
    setInterimTranscript('');
    setError(null);

    let needsExplicitPermissionRequest = true;
    if (
      typeof navigator !== 'undefined' &&
      navigator.permissions &&
      typeof navigator.permissions.query === 'function'
    ) {
      try {
        const permStatus = await navigator.permissions.query({
          name: 'microphone' as PermissionName,
        });
        if (permStatus.state === 'granted') {
          needsExplicitPermissionRequest = false;
        }
      } catch {
        // Fallback to getUserMedia permission prompt if Permissions API does not support microphone query
      }
    }

    if (sessionTokenRef.current !== activeToken) {
      return;
    }

    if (
      needsExplicitPermissionRequest &&
      typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function'
    ) {
      setIsRequestingPermission(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      } catch (err) {
        if (sessionTokenRef.current !== activeToken) {
          return;
        }
        setIsRequestingPermission(false);

        const errName = err instanceof DOMException ? err.name : '';
        if (
          errName === 'NotAllowedError' ||
          errName === 'PermissionDeniedError' ||
          errName === 'SecurityError'
        ) {
          setError(
            'Microphone permission was denied. Please allow microphone access in your browser settings and try again.'
          );
        } else if (
          errName === 'NotFoundError' ||
          errName === 'DevicesNotFoundError'
        ) {
          setError(
            'No microphone was found on this device. Please connect a microphone and try again.'
          );
        } else if (
          errName === 'NotReadableError' ||
          errName === 'TrackStartError'
        ) {
          setError(
            'Your microphone is currently unavailable or in use by another app. Please check and try again.'
          );
        } else {
          setError(
            'Unable to access your microphone. Please check your browser permissions and try again.'
          );
        }
        return;
      }
      setIsRequestingPermission(false);
    }

    if (sessionTokenRef.current !== activeToken) {
      return;
    }

    const recognition = new RecognitionCtor();
    recognition.lang = locale;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      if (sessionTokenRef.current !== activeToken) {
        return;
      }
      setIsListening(true);
    };

    recognition.onresult = (event: BrowserSpeechRecognitionEvent) => {
      if (sessionTokenRef.current !== activeToken) {
        return;
      }

      let newlyFinalized = '';
      let currentInterim = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const phrase = result[0]?.transcript ?? '';
        if (result.isFinal) {
          newlyFinalized = appendSegment(newlyFinalized, phrase);
        } else {
          currentInterim = appendSegment(currentInterim, phrase);
        }
      }

      if (newlyFinalized) {
        finalTranscriptRef.current = appendSegment(
          finalTranscriptRef.current,
          newlyFinalized
        );
        setTranscriptState(finalTranscriptRef.current);
        hasDetectedSpeechRef.current = true;
      }

      if (currentInterim) {
        hasDetectedSpeechRef.current = true;
      }
      interimTranscriptRef.current = currentInterim;
      setInterimTranscript(currentInterim);
    };

    recognition.onerror = (event: BrowserSpeechRecognitionErrorEvent) => {
      if (sessionTokenRef.current !== activeToken) {
        return;
      }

      if (event.error === 'aborted' && manualStopRef.current) {
        return;
      }

      hasErrorRef.current = true;
      interimTranscriptRef.current = '';
      setIsListening(false);
      setInterimTranscript('');

      switch (event.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          setError(
            'Microphone permission was denied. Please allow microphone access in your browser settings and try again.'
          );
          break;
        case 'no-speech':
          setError(
            'No speech was detected. Please check your microphone and try speaking again.'
          );
          break;
        case 'audio-capture':
          setError(
            'No working microphone was detected. Please connect a microphone and try again.'
          );
          break;
        case 'network':
          setError(
            'Speech recognition could not reach the browser speech service. Please check your internet connection and try again.'
          );
          break;
        case 'language-not-supported':
          setError(
            `This browser does not support speech recognition for ${locale}. Try switching language or using the text fallback.`
          );
          break;
        default:
          setError(
            'Speech recognition could not complete. Please tap the microphone to try again.'
          );
          break;
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }

      if (sessionTokenRef.current !== activeToken) {
        return;
      }

      if (interimTranscriptRef.current.trim()) {
        finalTranscriptRef.current = appendSegment(
          finalTranscriptRef.current,
          interimTranscriptRef.current
        );
        setTranscriptState(finalTranscriptRef.current);
        interimTranscriptRef.current = '';
      }

      setIsListening(false);
      setInterimTranscript('');

      if (
        !hasErrorRef.current &&
        !hasDetectedSpeechRef.current &&
        finalTranscriptRef.current.trim() === ''
      ) {
        setError(
          'No speech was detected. Please tap the microphone and try speaking again.'
        );
      }
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setError(
        'Could not start speech recognition. Please tap the microphone to try again.'
      );
    }
  }, [isListening, isRequestingPermission, locale]);

  return {
    isSupported,
    isRequestingPermission,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    cancelListening: abortActiveRecognition,
    clearTranscript,
    setTranscript,
  };
}
