import { AlertCircle, Mic, MicOff, Square } from 'lucide-react';
import type { SpeechLocale } from '../types/practice';

interface MicrophoneControlProps {
  languageName: string;
  speechLocale: SpeechLocale;
  isSupported: boolean;
  isRequestingPermission: boolean;
  isListening: boolean;
  hasTranscript: boolean;
  error: string | null;
  onStart: () => void;
  onStop: () => void;
}

export function MicrophoneControl({
  languageName,
  speechLocale,
  isSupported,
  isRequestingPermission,
  isListening,
  hasTranscript,
  error,
  onStart,
  onStop,
}: MicrophoneControlProps) {
  const handleClick = () => {
    if (!isSupported || isRequestingPermission) {
      return;
    }
    if (isListening) {
      onStop();
    } else {
      onStart();
    }
  };

  const getButtonStyles = () => {
    if (!isSupported) {
      return 'bg-slate-200 text-slate-500 ring-8 ring-slate-100 cursor-not-allowed';
    }
    if (isListening) {
      return 'bg-red-600 text-white hover:bg-red-700 shadow-lg shadow-red-900/20 ring-8 ring-red-100 cursor-pointer active:scale-95';
    }
    if (isRequestingPermission) {
      return 'bg-teal-800 text-white shadow-lg shadow-teal-900/20 ring-8 ring-teal-100 cursor-wait';
    }
    return 'bg-teal-700 text-white hover:bg-teal-800 shadow-lg shadow-teal-900/20 ring-8 ring-teal-50 cursor-pointer active:scale-95';
  };

  const getStatusHeading = () => {
    if (!isSupported) {
      return 'Speech recognition unavailable';
    }
    if (isRequestingPermission) {
      return 'Requesting microphone permission…';
    }
    if (isListening) {
      return `Listening in ${languageName} (${speechLocale})`;
    }
    if (hasTranscript) {
      return `Tap microphone to record again (${languageName})`;
    }
    return `Tap microphone to speak (${languageName})`;
  };

  const getHelperText = () => {
    if (!isSupported) {
      return 'This browser does not support Web Speech API voice recognition. Use the text box on the right instead.';
    }
    if (isRequestingPermission) {
      return 'Please allow microphone access in your browser prompt.';
    }
    if (isListening) {
      return 'Speak naturally at your own pace. Tap the button above when you finish.';
    }
    if (hasTranscript) {
      return 'Recording again will clear your previous transcript and start a fresh take.';
    }
    return `Recognition language is set to ${languageName} (${speechLocale}).`;
  };

  return (
    <div className="flex flex-col items-center text-center py-6">
      <button
        type="button"
        onClick={handleClick}
        disabled={!isSupported || isRequestingPermission}
        aria-pressed={isListening}
        aria-label={
          !isSupported
            ? 'Speech recognition is not supported by this browser'
            : isListening
              ? `Stop recording in ${languageName}`
              : `Start speaking in ${languageName}`
        }
        className={`relative w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center transition-all duration-200 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-700 ${getButtonStyles()}`}
      >
        {!isSupported ? (
          <MicOff
            className="w-11 h-11 sm:w-12 sm:h-12"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : isListening ? (
          <Square
            className="w-9 h-9 sm:w-10 sm:h-10 fill-current"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        ) : (
          <Mic
            className="w-11 h-11 sm:w-12 sm:h-12"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        )}
      </button>

      <div className="mt-5 space-y-1.5 max-w-md">
        {isListening && (
          <p className="inline-flex items-center justify-center gap-2 text-xs font-semibold text-red-700">
            <span
              className="w-2 h-2 rounded-full bg-red-600 animate-pulse"
              aria-hidden="true"
            />
            <span>Listening · Recording active</span>
          </p>
        )}

        <p className="text-sm font-semibold text-slate-900">
          {getStatusHeading()}
        </p>

        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
          {getHelperText()}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 w-full rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-left flex items-start gap-2.5 text-xs sm:text-sm text-red-800"
        >
          <AlertCircle
            className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}
    </div>
  );
}
