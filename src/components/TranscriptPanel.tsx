import {
  AlertTriangle,
  ArrowRight,
  AudioLines,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { ActionButton } from './ActionButton';
import type { SpeechLocale } from '../types/practice';

interface TranscriptPanelProps {
  languageName: string;
  speechLocale: SpeechLocale;
  topicTitle: string;
  isSupported: boolean;
  isListening: boolean;
  isConverting: boolean;
  transcript: string;
  interimTranscript: string;
  onClear: () => void;
  onFallbackChange: (value: string) => void;
  onConvert: () => void;
}

export function TranscriptPanel({
  languageName,
  speechLocale,
  topicTitle,
  isSupported,
  isListening,
  isConverting,
  transcript,
  interimTranscript,
  onClear,
  onFallbackChange,
  onConvert,
}: TranscriptPanelProps) {
  const hasFinalText = Boolean(transcript.trim());
  const hasAnyText = Boolean(transcript.trim() || interimTranscript.trim());

  return (
    <section
      aria-labelledby="recognised-speech-heading"
      className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <h2
            id="recognised-speech-heading"
            className="font-display text-lg font-semibold text-slate-900"
          >
            Recognised speech
          </h2>
          {isListening && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700">
              <span
                className="w-2 h-2 rounded-full bg-red-600 animate-pulse"
                aria-hidden="true"
              />
              <span>Listening</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <p className="text-xs sm:text-sm text-slate-500">
            <span>
              {languageName} ({speechLocale})
            </span>
            <span className="mx-2 text-slate-300" aria-hidden="true">
              ·
            </span>
            <span>{topicTitle}</span>
          </p>

          {hasAnyText && !isListening && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {!isSupported ? (
        <div className="flex-1 flex flex-col justify-between gap-4 pt-5">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
            <AlertTriangle
              className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold">
                Voice recognition is not supported in this browser
              </p>
              <p className="text-xs sm:text-sm text-amber-800 leading-relaxed">
                Your current browser does not provide the Web Speech API
                (SpeechRecognition). Use a supported browser such as Google
                Chrome or Microsoft Edge for microphone input, or type your
                response below as a fallback.
              </p>
            </div>
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <label
              htmlFor="fallback-speech-input"
              className="text-xs font-medium text-slate-600"
            >
              Text input fallback ({languageName})
            </label>
            <textarea
              id="fallback-speech-input"
              value={transcript}
              onChange={(e) => onFallbackChange(e.target.value)}
              placeholder={`Type what you want to practise saying in ${languageName}…`}
              rows={5}
              className="w-full flex-1 min-h-[140px] rounded-xl border border-slate-300 bg-slate-50/50 p-4 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20 resize-y"
            />
          </div>

          {hasFinalText && (
            <div className="pt-2 flex justify-end">
              <ActionButton
                onClick={onConvert}
                disabled={isConverting || !hasFinalText}
              >
                {isConverting ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Converting…</span>
                  </>
                ) : (
                  <>
                    <span>Convert to Simple English</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </ActionButton>
            </div>
          )}
        </div>
      ) : hasAnyText ? (
        <div className="flex-1 flex flex-col justify-between gap-5 pt-5">
          <div
            aria-live="polite"
            className="min-h-[160px] rounded-xl bg-slate-50/70 border border-slate-100 p-5 text-base sm:text-lg leading-relaxed whitespace-pre-wrap"
          >
            {transcript && (
              <span className="text-slate-900">{transcript}</span>
            )}
            {transcript && interimTranscript && ' '}
            {interimTranscript && (
              <span className="text-slate-500">{interimTranscript}</span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-1">
            <p className="text-xs text-slate-500">
              {isListening
                ? 'Speaking now — stop recording when you finish to convert to English.'
                : 'Your recognised speech stays visible here. Convert it to English or record again.'}
            </p>

            {!isListening && hasFinalText && (
              <ActionButton
                onClick={onConvert}
                disabled={isConverting}
                className="self-start sm:self-auto"
              >
                {isConverting ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Converting…</span>
                  </>
                ) : (
                  <>
                    <span>Convert to Simple English</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </ActionButton>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-[220px] flex flex-col items-center justify-center text-center py-8 px-4">
          <div
            className="w-11 h-11 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mb-4"
            aria-hidden="true"
          >
            <AudioLines className="w-5 h-5" />
          </div>
          <p className="text-sm font-medium text-slate-800 max-w-md">
            {isListening
              ? `Listening in ${languageName} (${speechLocale})…`
              : 'Recognised speech will appear here.'}
          </p>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md leading-relaxed">
            {isListening
              ? 'Start speaking clearly into your microphone. Your words will appear in this space.'
              : `Tap the microphone button and speak in ${languageName}. Your spoken words will be transcribed here.`}
          </p>
        </div>
      )}
    </section>
  );
}
